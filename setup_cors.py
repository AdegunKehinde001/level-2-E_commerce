import subprocess
import sys

# Install firebase-admin if not present
try:
    import firebase_admin
except ImportError:
    print("Installing firebase-admin...")
    subprocess.check_call([sys.executable, "-m", "pip", "install", "firebase-admin", "google-cloud-storage"])

from firebase_admin import credentials, initialize_app, storage
from google.cloud import storage as gcloud_storage

# Set up credentials - we'll use application default credentials
# You need to set GOOGLE_APPLICATION_CREDENTIALS environment variable
# Or download service account JSON from Firebase Console

import os

# Path to your service account key file (download from Firebase Console)
service_account_path = os.path.expanduser("~/.config/gcloud/application_default_credentials.json")

if not os.path.exists(service_account_path):
    print("ERROR: Credentials file not found!")
    print("Please download your service account key from Firebase Console:")
    print("1. Go to https://console.firebase.google.com/")
    print("2. Select 'mkay2-871e8' project")
    print("3. Go to Project Settings → Service Accounts")
    print("4. Click 'Generate New Private Key'")
    print("5. Save it as: " + service_account_path)
    sys.exit(1)

try:
    # Initialize Firebase Admin SDK
    cred = credentials.Certificate(service_account_path)
    initialize_app(cred, {
        'storageBucket': 'mkay2-871e8.appspot.com'
    })
    
    # Get storage client
    client = gcloud_storage.Client(credentials=cred, project='mkay2-871e8')
    bucket = client.bucket('mkay2-871e8.appspot.com')
    
    # Define CORS configuration
    cors_config = [
        {
            "origin": ["http://127.0.0.1", "http://localhost", "http://localhost:*", "http://127.0.0.1:*"],
            "method": ["GET", "HEAD", "DELETE", "POST", "PUT"],
            "responseHeader": ["Content-Type", "*"],
            "maxAgeSeconds": 3600
        }
    ]
    
    # Apply CORS
    bucket.cors = cors_config
    bucket.patch()
    
    print("✓ CORS configuration applied successfully!")
    print("✓ Your bucket is now accessible from localhost")
    print("\nYou can now test file uploads from your local app.")
    
except Exception as e:
    print(f"Error: {e}")
    print("\nTroubleshooting:")
    print("1. Make sure you downloaded the service account key")
    print("2. Save it to: " + service_account_path)
    print("3. Run this script again")
