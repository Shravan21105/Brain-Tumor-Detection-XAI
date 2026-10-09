# Phase 1: Repository and Model Audit Report

## 1. Repository Status
- Identified the `backend/` directory which was previously deleted/unstaged in Git. It has been successfully restored via `git restore`.
- Identified the `frontend/` directory which remains intact.
- Located training notebooks (`Notebooks/BrainTumor_Detection_XAI.ipynb`).
- Located the trained model (`Models/BrainTumor_VGG16.keras`).

## 2. Model Configuration (Extracted from Training Notebook)
- **Model Framework:** TensorFlow / Keras (`.keras` format).
- **Architecture:** VGG16 base model (pretrained on ImageNet, `include_top=False`) with a custom classification head:
  - `GlobalAveragePooling2D()`
  - `Dense(128, relu)`
  - `Dropout(0.4)`
  - `Dense(4, softmax)`
- **Trainable Layers in VGG16:** The last three convolutional layers (`block5_conv1`, `block5_conv2`, `block5_conv3`) were unfrozen for fine-tuning.
- **Input Shape:** `(224, 224, 3)`.
- **Output Shape:** 4 classes.

## 3. Preprocessing Pipeline
- **Method:** `Image.Resampling.LANCZOS` to resize images to `224x224`.
- **Format:** Converted to NumPy float32 array.
- **Scaling/Normalization:** `tensorflow.keras.applications.vgg16.preprocess_input` is used to scale pixel values correctly for the VGG16 network (BGR conversion and ImageNet mean subtraction).

## 4. Class Mapping
The notebook explicitly defines the class mapping to avoid OS-dependent listing order:
```python
CLASS_TO_INDEX = {
    "pituitary": 0,
    "glioma": 1,
    "meningioma": 2,
    "notumor": 3
}
```
**This exact mapping will be strictly enforced during API inference.**

## 5. XAI Target Convolutional Layer
Since the base model ends with a global pooling layer applied to VGG16's outputs, the last suitable spatial feature map for Grad-CAM is **`block5_conv3`**. This layer's weights were also fine-tuned, ensuring it contains highly relevant domain-specific features.

## 6. Unresolved Issues / Next Steps
- The model loading takes some time to initialize TensorFlow due to `oneDNN` optimizers. We will ensure the FastAPI backend loads this model exactly once at startup and caches it for all requests to ensure fast inference responses.
- The `backend/` directory needs a fresh configuration and clean database migrations to match the actual endpoints the frontend expects.

**Conclusion:** The audit is complete. We have successfully extracted all ground-truth training parameters. We can now proceed to Phase 2: Backend foundation and database setup.
