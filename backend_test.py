import requests
import sys
import json
from datetime import datetime

class TranslatorAPITester:
    def __init__(self, base_url="https://translatify-4.preview.emergentagent.com"):
        self.base_url = base_url
        self.api_url = f"{base_url}/api"
        self.tests_run = 0
        self.tests_passed = 0

    def run_test(self, name, method, endpoint, expected_status, data=None, timeout=30):
        """Run a single API test"""
        url = f"{self.api_url}/{endpoint}"
        headers = {'Content-Type': 'application/json'}

        self.tests_run += 1
        print(f"\n🔍 Testing {name}...")
        print(f"   URL: {url}")
        
        try:
            if method == 'GET':
                response = requests.get(url, headers=headers, timeout=timeout)
            elif method == 'POST':
                response = requests.post(url, json=data, headers=headers, timeout=timeout)
            elif method == 'DELETE':
                response = requests.delete(url, headers=headers, timeout=timeout)

            print(f"   Status Code: {response.status_code}")
            
            success = response.status_code == expected_status
            if success:
                self.tests_passed += 1
                print(f"✅ Passed - Status: {response.status_code}")
                try:
                    response_data = response.json()
                    print(f"   Response: {json.dumps(response_data, indent=2)[:200]}...")
                    return True, response_data
                except:
                    return True, {}
            else:
                print(f"❌ Failed - Expected {expected_status}, got {response.status_code}")
                try:
                    error_data = response.json()
                    print(f"   Error: {error_data}")
                except:
                    print(f"   Error: {response.text}")
                return False, {}

        except requests.exceptions.Timeout:
            print(f"❌ Failed - Request timed out after {timeout} seconds")
            return False, {}
        except Exception as e:
            print(f"❌ Failed - Error: {str(e)}")
            return False, {}

    def test_root_endpoint(self):
        """Test the root API endpoint"""
        return self.run_test("Root API Endpoint", "GET", "", 200)

    def test_get_languages(self):
        """Test getting supported languages"""
        success, response = self.run_test("Get Supported Languages", "GET", "languages", 200)
        if success and 'languages' in response:
            languages = response['languages']
            print(f"   Found {len(languages)} supported languages")
            # Check if English and Spanish are present
            en_found = any(lang['code'] == 'en' for lang in languages)
            es_found = any(lang['code'] == 'es' for lang in languages)
            if en_found and es_found:
                print("   ✅ English and Spanish languages found")
            else:
                print("   ⚠️  English or Spanish not found in languages")
        return success, response

    def test_translation(self):
        """Test text translation"""
        translation_data = {
            "text": "Hello, how are you?",
            "source_language": "en",
            "target_language": "es"
        }
        success, response = self.run_test(
            "Text Translation (EN->ES)", 
            "POST", 
            "translate", 
            200, 
            translation_data,
            timeout=60  # Longer timeout for LLM response
        )
        
        if success:
            required_fields = ['id', 'original_text', 'translated_text', 'source_language', 'target_language', 'timestamp']
            missing_fields = [field for field in required_fields if field not in response]
            if missing_fields:
                print(f"   ⚠️  Missing fields in response: {missing_fields}")
            else:
                print("   ✅ All required fields present in translation response")
                print(f"   Original: {response['original_text']}")
                print(f"   Translated: {response['translated_text']}")
        
        return success, response

    def test_translation_different_languages(self):
        """Test translation with different language pair"""
        translation_data = {
            "text": "Good morning",
            "source_language": "en",
            "target_language": "fr"
        }
        success, response = self.run_test(
            "Text Translation (EN->FR)", 
            "POST", 
            "translate", 
            200, 
            translation_data,
            timeout=60
        )
        return success, response

    def test_get_translation_history(self):
        """Test getting translation history"""
        success, response = self.run_test("Get Translation History", "GET", "translation-history", 200)
        if success and isinstance(response, list):
            print(f"   Found {len(response)} translation history items")
            if len(response) > 0:
                # Check structure of first item
                first_item = response[0]
                required_fields = ['id', 'original_text', 'translated_text', 'source_language', 'target_language', 'timestamp']
                missing_fields = [field for field in required_fields if field not in first_item]
                if missing_fields:
                    print(f"   ⚠️  Missing fields in history item: {missing_fields}")
                else:
                    print("   ✅ History items have correct structure")
        return success, response

    def test_clear_translation_history(self):
        """Test clearing translation history"""
        success, response = self.run_test("Clear Translation History", "DELETE", "translation-history", 200)
        if success and 'message' in response:
            print(f"   {response['message']}")
        return success, response

    def test_invalid_translation(self):
        """Test translation with invalid data"""
        invalid_data = {
            "text": "",  # Empty text
            "source_language": "en",
            "target_language": "es"
        }
        success, response = self.run_test(
            "Invalid Translation (Empty Text)", 
            "POST", 
            "translate", 
            500,  # Expecting error
            invalid_data
        )
        return success, response

def main():
    print("🚀 Starting Multi-Language Translator API Tests")
    print("=" * 60)
    
    tester = TranslatorAPITester()
    
    # Test sequence
    print("\n📋 Running API Tests...")
    
    # 1. Test root endpoint
    tester.test_root_endpoint()
    
    # 2. Test languages endpoint
    tester.test_get_languages()
    
    # 3. Test translation functionality
    tester.test_translation()
    tester.test_translation_different_languages()
    
    # 4. Test history functionality
    tester.test_get_translation_history()
    
    # 5. Test invalid cases
    tester.test_invalid_translation()
    
    # 6. Test clear history (do this last)
    # tester.test_clear_translation_history()  # Commented out to preserve history
    
    # Print final results
    print("\n" + "=" * 60)
    print(f"📊 Test Results: {tester.tests_passed}/{tester.tests_run} tests passed")
    
    if tester.tests_passed == tester.tests_run:
        print("🎉 All tests passed! Backend API is working correctly.")
        return 0
    else:
        failed_tests = tester.tests_run - tester.tests_passed
        print(f"⚠️  {failed_tests} test(s) failed. Please check the issues above.")
        return 1

if __name__ == "__main__":
    sys.exit(main())