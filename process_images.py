import json
import os
import requests
import base64
import mimetypes
from google import genai
from google.genai import types
from PIL import Image
import io

# Fetch the API key from the environment variable
GEMINI_API_KEY = os.environ.get("GEMINI_API_KEY")
if not GEMINI_API_KEY:
    raise ValueError("GEMINI_API_KEY environment variable not set.")

def save_binary_file(file_name, data):
    """Helper function to save binary data to a file."""
    with open(file_name, "wb") as f:
        f.write(data)
    print(f"File saved to: {file_name}")

def remove_background_with_gemini(image_data, output_path):
    """
    Removes the background from an image using the Gemini API.

    Args:
        image_data: The raw image data.
        output_path: Path where the processed image should be saved.

    Returns:
        True if successful, False otherwise.
    """
    try:
        print("Processing image with Gemini...")
        
        # Create the Gemini client
        client = genai.Client(api_key=GEMINI_API_KEY)
        
        # Convert image data to base64
        image_base64 = base64.b64encode(image_data).decode('utf-8')
        
        # Detect MIME type
        img = Image.open(io.BytesIO(image_data))
        if img.format:
            mime_type = f"image/{img.format.lower()}"
        else:
            mime_type = "image/jpeg"
        
        model = "gemini-2.5-flash-image-preview"
        contents = [
            types.Content(
                role="user",
                parts=[
                    types.Part.from_text(text="remove backgrounds from these pictures, i only want to see bollards"),
                    types.Part.from_bytes(data=image_data, mime_type=mime_type),
                ],
            ),
        ]
        
        generate_content_config = types.GenerateContentConfig(
            response_modalities=[
                "IMAGE",
                "TEXT",
            ],
        )

        file_index = 0
        for chunk in client.models.generate_content_stream(
            model=model,
            contents=contents,
            config=generate_content_config,
        ):
            if (
                chunk.candidates is None
                or chunk.candidates[0].content is None
                or chunk.candidates[0].content.parts is None
            ):
                continue
                
            for part in chunk.candidates[0].content.parts:
                if part.inline_data and part.inline_data.data:
                    # Save the processed image
                    base_name = os.path.splitext(output_path)[0]
                    file_extension = mimetypes.guess_extension(part.inline_data.mime_type)
                    if not file_extension:
                        file_extension = ".png"  # Default fallback
                    
                    final_output_path = f"{base_name}_processed_{file_index}{file_extension}"
                    save_binary_file(final_output_path, part.inline_data.data)
                    file_index += 1
                    return True
                elif hasattr(part, 'text') and part.text:
                    print(f"Gemini response: {part.text}")
        
        print("No image data received from Gemini API")
        return False

    except Exception as e:
        print(f"An error occurred during Gemini processing: {e}")
        return False

def process_bollard_images():
    """
    Processes bollard images from a JSON file, removes the background using the
    Gemini API, and saves the processed images to a directory.
    """
    base_dir = os.path.dirname(os.path.abspath(__file__))
    json_path = os.path.join(base_dir, 'bollards.json')
    output_dir = os.path.join(base_dir, 'processed_bollards')

    # Create the output directory if it doesn't exist
    if not os.path.exists(output_dir):
        os.makedirs(output_dir)

    # Load the bollards data from the JSON file
    with open(json_path, 'r') as f:
        data = json.load(f)
        bollards = data.get('bollards', [])

    # Process each bollard image
    for bollard in bollards:
        image_url = bollard.get('image_url')
        if not image_url:
            continue

        try:
            # Fetch the image from the URL
            response = requests.get(image_url, stream=True)
            response.raise_for_status()

            # Get the image data
            image_data = response.content

            # Create a unique filename for the processed image
            image_filename = os.path.basename(image_url)
            output_path = os.path.join(output_dir, image_filename)
            
            # Remove the background using the Gemini function
            success = remove_background_with_gemini(image_data, output_path)
            
            if success:
                print(f"Successfully processed image from: {image_url}")
            else:
                print(f"Failed to process image from: {image_url}")

        except requests.exceptions.RequestException as e:
            print(f"Error fetching image {image_url}: {e}")
        except IOError as e:
            print(f"Error saving image {image_url}: {e}")

if __name__ == '__main__':
    process_bollard_images()