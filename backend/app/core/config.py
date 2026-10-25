from pydantic_settings import BaseSettings
from typing import List
import os

class Settings(BaseSettings):
    APP_NAME: str = "NeuroXAI"
    APP_VERSION: str = "1.0.0"
    ENVIRONMENT: str = "development"
    DEBUG: bool = True

    # Server
    HOST: str = "0.0.0.0"
    PORT: int = 8000
    ALLOWED_ORIGINS: List[str] = ["http://localhost:5173", "http://localhost:3000"]

    # Model
    MODEL_PATH: str = os.path.abspath(os.path.join(os.path.dirname(__file__), "../../../Models/BrainTumor_VGG16.keras"))
    MODEL_INPUT_SIZE: int = 224
    MODEL_INPUT_CHANNELS: int = 3
    CLASS_NAMES: List[str] = ["pituitary", "glioma", "meningioma", "notumor"]
    # Database
    DATABASE_URL: str = "postgresql://postgres:postgres@localhost:5432/neuroxai"
    DATABASE_ECHO: bool = False

    # Storage
    UPLOAD_FOLDER: str = os.path.abspath(os.path.join(os.path.dirname(__file__), "../../temp_uploads"))
    ANALYSIS_FOLDER: str = os.path.abspath(os.path.join(os.path.dirname(__file__), "../../stored_analyses"))
    REPORTS_FOLDER: str = os.path.abspath(os.path.join(os.path.dirname(__file__), "../../generated_reports"))
    MAX_UPLOAD_SIZE: int = 10 * 1024 * 1024  # 10MB

    class Config:
        env_file = ".env"
        case_sensitive = True

    def model_post_init(self, __context):
        backend_dir = os.path.abspath(os.path.join(os.path.dirname(__file__), "../.."))
        if not os.path.isabs(self.UPLOAD_FOLDER):
            self.UPLOAD_FOLDER = os.path.abspath(os.path.join(backend_dir, self.UPLOAD_FOLDER))
        if not os.path.isabs(self.ANALYSIS_FOLDER):
            self.ANALYSIS_FOLDER = os.path.abspath(os.path.join(backend_dir, self.ANALYSIS_FOLDER))
        if not os.path.isabs(self.REPORTS_FOLDER):
            self.REPORTS_FOLDER = os.path.abspath(os.path.join(backend_dir, self.REPORTS_FOLDER))
        if not os.path.isabs(self.MODEL_PATH):
            self.MODEL_PATH = os.path.abspath(os.path.join(backend_dir, self.MODEL_PATH))

settings = Settings()
