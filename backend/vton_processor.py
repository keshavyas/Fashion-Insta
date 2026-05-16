import cv2
import numpy as np
import sys
import os

# Try to import mediapipe with fallbacks
try:
    import mediapipe as mp
    from mediapipe.solutions import pose as mp_pose
    HAS_MEDIAPIPE = True
except (ImportError, AttributeError):
    HAS_MEDIAPIPE = False

def remove_background_and_hanger(img):
    """Robust background removal and hanger detection."""
    # Ensure we have a BGR image for floodfill (must be 1 or 3 channels)
    if img.shape[2] == 4:
        bgr_img = img[:, :, :3].copy()
    else:
        bgr_img = img.copy()
    
    # 1. Background removal using multiple strategies
    # Strategy A: Floodfill from corners (handles off-white/grayish backgrounds)
    h, w = bgr_img.shape[:2]
    mask = np.zeros((h+2, w+2), np.uint8)
    
    # Floodfill from 4 corners to find background
    # We use a slightly higher tolerance to handle compression artifacts
    tol = (15, 15, 15)
    cv2.floodFill(bgr_img, mask, (0, 0), (0, 0, 0), tol, tol, 8 | cv2.FLOODFILL_MASK_ONLY)
    cv2.floodFill(bgr_img, mask, (w-1, 0), (0, 0, 0), tol, tol, 8 | cv2.FLOODFILL_MASK_ONLY)
    cv2.floodFill(bgr_img, mask, (0, h-1), (0, 0, 0), tol, tol, 8 | cv2.FLOODFILL_MASK_ONLY)
    cv2.floodFill(bgr_img, mask, (w-1, h-1), (0, 0, 0), tol, tol, 8 | cv2.FLOODFILL_MASK_ONLY)
    
    # The mask from floodfill has 1 for background, 0 for foreground
    # Invert it for alpha
    alpha = (1 - mask[1:-1, 1:-1]) * 255
    
    # Strategy B: Color-based thresholding for "white" backgrounds
    gray = cv2.cvtColor(bgr_img, cv2.COLOR_BGR2GRAY)
    _, thresh = cv2.threshold(gray, 245, 255, cv2.THRESH_BINARY_INV)
    
    # Combine masks (Intersection to be safe)
    combined_alpha = cv2.bitwise_and(alpha, thresh)
    
    # Create the final BGRA image
    b, g, r = cv2.split(bgr_img)
    img_bgra = cv2.merge([b, g, r, combined_alpha])

    # 2. Hanger removal: Use contours to find the main garment body
    contours, _ = cv2.findContours(combined_alpha, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
    if contours:
        # Sort by area and pick the largest one (the shirt)
        c = max(contours, key=cv2.contourArea)
        x_c, y_c, w_c, h_c = cv2.boundingRect(c)
        
        # Scan from top to find where the shirt "shoulders" start
        max_w = w_c
        start_y = y_c
        for row in range(y_c, y_c + h_c // 2):
            row_width = np.sum(combined_alpha[row, x_c:x_c+w_c] > 0)
            if row_width > max_w * 0.6:
                start_y = max(y_c, row - 5)
                break
        
        # Final crop
        img_bgra = img_bgra[start_y:y_c+h_c, x_c:x_c+w_c]
    
    return img_bgra

def estimate_landmarks_fallback(img):
    """Estimate body landmarks based on face detection if MediaPipe fails."""
    face_cascade = cv2.CascadeClassifier(cv2.data.haarcascades + 'haarcascade_frontalface_default.xml')
    gray = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY)
    faces = face_cascade.detectMultiScale(gray, 1.1, 4)
    
    if len(faces) == 0:
        return None
    
    faces = sorted(faces, key=lambda f: f[2]*f[3], reverse=True)
    (x, y, w, h) = faces[0]
    face_center_x = x + w/2
    
    # Proportions
    shoulder_y = y + h * 1.5
    shoulder_width = w * 3.5
    
    ls = np.array([face_center_x - shoulder_width/2, shoulder_y])
    rs = np.array([face_center_x + shoulder_width/2, shoulder_y])
    
    # Torso height estimation (visible part)
    h_img = img.shape[0]
    torso_bottom_y = min(h_img - 10, shoulder_y + h * 5.0)
    
    lh = np.array([ls[0], torso_bottom_y])
    rh = np.array([rs[0], torso_bottom_y])
    
    return ls, rs, lh, rh

def process_tryon(person_path, cloth_path, output_path):
    try:
        person_img = cv2.imread(person_path)
        cloth_img = cv2.imread(cloth_path, cv2.IMREAD_UNCHANGED)
        
        if person_img is None or cloth_img is None:
            return False

        h_p, w_p, _ = person_img.shape
        # Optimize size
        if max(h_p, w_p) > 1200:
            scale = 1200 / max(h_p, w_p)
            person_img = cv2.resize(person_img, (0,0), fx=scale, fy=scale)
            h_p, w_p, _ = person_img.shape

        # Clean cloth image
        cloth_img = remove_background_and_hanger(cloth_img)
        h_c, w_c, _ = cloth_img.shape
        
        ls, rs, lh, rh = None, None, None, None
        
        if HAS_MEDIAPIPE:
            try:
                with mp_pose.Pose(static_image_mode=True, min_detection_confidence=0.5) as pose:
                    results = pose.process(cv2.cvtColor(person_img, cv2.COLOR_BGR2RGB))
                    if results.pose_landmarks:
                        landmarks = results.pose_landmarks.landmark
                        # 11: L Shoulder, 12: R Shoulder, 23: L Hip, 24: R Hip
                        ls = np.array([landmarks[11].x * w_p, landmarks[11].y * h_p])
                        rs = np.array([landmarks[12].x * w_p, landmarks[12].y * h_p])
                        
                        # Check visibility of hips
                        if landmarks[23].visibility > 0.5:
                            lh = np.array([landmarks[23].x * w_p, landmarks[23].y * h_p])
                            rh = np.array([landmarks[24].x * w_p, landmarks[24].y * h_p])
                        else:
                            # Estimate hips if not visible (e.g. portrait)
                            dist = np.linalg.norm(rs - ls)
                            lh = ls + np.array([0, dist * 1.5])
                            rh = rs + np.array([0, dist * 1.5])
            except: pass

        if ls is None:
            landmarks = estimate_landmarks_fallback(person_img)
            if landmarks:
                ls, rs, lh, rh = landmarks
            else:
                return False

        # Points mapping for perspective transform
        # We map cloth corners to body landmarks
        src_pts = np.float32([[0, 0], [w_c, 0], [0, h_c], [w_c, h_c]])
        
        # Refine destination points for a "fitted" look
        # Shoulders should be slightly wider than landmarks
        sw = np.linalg.norm(rs - ls)
        # Offset to cover the body
        tl_dest = ls - np.array([sw*0.15, sw*0.1])
        tr_dest = rs + np.array([sw*0.15, -sw*0.1])
        
        # Bottom points should follow the torso
        bl_dest = lh - np.array([sw*0.1, 0])
        br_dest = rh + np.array([sw*0.1, 0])
        
        # Clamp to image boundaries and ensure float32 type
        dst_pts = np.float32([tl_dest, tr_dest, bl_dest, br_dest])
        dst_pts = np.clip(dst_pts, [0, 0], [w_p-1, h_p-1]).astype(np.float32)
        src_pts = src_pts.astype(np.float32)

        M = cv2.getPerspectiveTransform(src_pts, dst_pts)
        warped_cloth = cv2.warpPerspective(cloth_img, M, (w_p, h_p), flags=cv2.INTER_LINEAR, borderMode=cv2.BORDER_CONSTANT, borderValue=(0,0,0,0))
        
        # 3. Enhanced Blending
        mask = warped_cloth[:, :, 3]
        
        # Soften the edges of the mask to avoid "pasted" look
        mask_soft = cv2.GaussianBlur(mask, (7, 7), 0)
        mask_3d = np.expand_dims(mask_soft / 255.0, axis=2)
        
        # Color & Lighting Matching
        # Adjust cloth lighting to match the person's torso region
        # Extract region of interest from person image where cloth will be
        roi_mask = (mask > 0).astype(np.uint8)
        if np.sum(roi_mask) > 0:
            person_roi = cv2.bitwise_and(person_img, person_img, mask=roi_mask)
            cloth_roi = warped_cloth[:, :, :3]
            
            p_mean = cv2.mean(person_img, mask=roi_mask)[:3]
            c_mean = cv2.mean(cloth_roi, mask=roi_mask)[:3]
            
            # Simple linear color transfer
            for i in range(3):
                ratio = (p_mean[i] + 10) / (c_mean[i] + 10)
                # Dampen the effect to keep original cloth colors mostly
                ratio = ratio * 0.4 + 0.6 
                warped_cloth[:, :, i] = np.clip(warped_cloth[:, :, i] * ratio, 0, 255).astype(np.uint8)

        # Final Compositing
        result = (person_img * (1.0 - mask_3d) + warped_cloth[:, :, :3] * mask_3d).astype(np.uint8)

        cv2.imwrite(output_path, result)
        return True

    except Exception as e:
        print(f"Error: {e}")
        return False

if __name__ == "__main__":
    if len(sys.argv) < 4: sys.exit(1)
    if process_tryon(sys.argv[1], sys.argv[2], sys.argv[3]):
        print("Success")
        sys.exit(0)
    else: sys.exit(1)
