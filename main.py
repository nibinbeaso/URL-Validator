import requests
import socket
import whois
import urllib.parse
from bs4 import BeautifulSoup
from datetime import datetime
import time
import re
import ssl
from OpenSSL import crypto
from selenium import webdriver
from selenium.webdriver.chrome.service import Service
from selenium.webdriver.common.by import By
from selenium.webdriver.chrome.options import Options
from PIL import Image
import io
from ipwhois import IPWhois
import os
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

class URLRequest(BaseModel):
    url: str

def is_basic_url(url):
    pattern = r'^(https?:\/\/)?(www\.)?[^\/]+(\/)?$'
    return re.match(pattern, url) is not None

def is_valid_url(url):
    pattern = re.compile(
        r'^(https?://)'  
        r'(([A-Z0-9]([A-Z0-9-]{0,61}[A-Z0-9])?\.)+[A-Z]{2,6}\.?|'  
        r'localhost|'  
        r'\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3}|'  
        r'\[?[A-F0-9]*:[A-F0-9:]+\]?)'  
        r'(?::\d+)?'  
        r'(?:/?|[/?]\S+)$', re.IGNORECASE)
    return re.match(pattern, url) is not None

def capture_screenshot(url):
    chrome_options = Options()
    chrome_options.add_argument("--headless")
    chrome_options.add_argument("--disable-gpu")
    chrome_options.add_argument("--window-size=1920,1080")
    chrome_options.add_argument('--no-sandbox')
    chrome_options.add_argument('--disable-dev-shm-usage')
    chrome_options.add_argument('--log-level=3')  
    
    driver_service = Service("ChromeDriver/chromedriver.exe") # Specify your ChromeDriver location
    driver = webdriver.Chrome(service=driver_service, options=chrome_options)
    
    try:
        driver.get(url)
        time.sleep(2)
        screenshot = driver.get_screenshot_as_png()
        image = Image.open(io.BytesIO(screenshot))
        static_dir = "static"
        if not os.path.exists(static_dir):
            os.makedirs(static_dir)
        image_path = os.path.join(static_dir, "screenshot.png")
        image.save(image_path)
        return "static/screenshot.png" # Specify Path to Save
    except Exception as e:
        print(f"Exception occurred while capturing screenshot: {e}")
        return None
    finally:
        driver.quit()

def get_ssl_expiry_date(domain):
    try:
        cert = ssl.get_server_certificate((domain, 443))
        x509 = crypto.load_certificate(crypto.FILETYPE_PEM, cert)
        expiry_date = datetime.strptime(x509.get_notAfter().decode("ascii"), "%Y%m%d%H%M%SZ")
        return expiry_date
    except Exception as e:
        print(f"Exception occurred while fetching SSL certificate data: {e}")
        return None

def get_hosting_provider(ip):
    try:
        obj = IPWhois(ip)
        results = obj.lookup_rdap(depth=1)
        return results['network']['name'] if 'network' in results and 'name' in results['network'] else 'Unknown'
    except Exception as e:
        print(f"Exception occurred while fetching hosting provider data: {e}")
        return 'Unknown'

def get_url_info(url):
    decoded_url = urllib.parse.unquote(url)

    parsed_url = urllib.parse.urlparse(url)
    parent_domain = parsed_url.netloc

    try:
        ip_address = socket.gethostbyname(parent_domain)
    except socket.gaierror:
        ip_address = None

    hosting_provider = get_hosting_provider(ip_address) if ip_address else 'Unknown'

    try:
        response = requests.get(url)
        soup = BeautifulSoup(response.content, 'html.parser')
        site_title = soup.title.string if soup.title else None
    except requests.RequestException:
        site_title = None

    try:
        response = requests.get(url, allow_redirects=True)
        redirections = response.history
        url_redirections = [i.url for i in redirections]
        url_redirections.append(response.url)
    except requests.RequestException:
        url_redirections = []

    api_key = '' # Enter your VirusTotal API Key
    categories = {}
    analysis_stats = {"malicious": 0, "suspicious": 0, "malware": 0}
    reputation = 0
    try:
        headers = {
            "x-apikey": api_key
        }

        submit_url = "https://www.virustotal.com/api/v3/urls"
        response = requests.post(submit_url, headers=headers, data={"url": url})

        if response.status_code == 200:
            scan_id = response.json()['data']['id'].split('-')[1]

            report_url = f"https://www.virustotal.com/api/v3/urls/{scan_id}"
            while True:
                report_response = requests.get(report_url, headers=headers)
                if report_response.status_code == 200:
                    vt_data = report_response.json()
                    attributes = vt_data.get("data", {}).get("attributes", {})
                    categories = attributes.get("categories", {})
                    analysis_stats = attributes.get("last_analysis_stats", {})
                    reputation = attributes.get("reputation", 0)
                    break
                elif report_response.status_code == 404:
                    time.sleep(2)
                else:
                    print(f"Error fetching report from VirusTotal API: {report_response.status_code}")
                    break
        else:
            print(f"Error submitting URL to VirusTotal API: {response.status_code}")
    except Exception as e:
        print(f"Exception occurred while fetching VirusTotal API data: {e}")

    domain_creation_date = None
    try:
        domain_info = whois.whois(parent_domain)
        if isinstance(domain_info.creation_date, list):
            domain_creation_date = domain_info.creation_date[0]
        else:
            domain_creation_date = domain_info.creation_date
        if isinstance(domain_creation_date, datetime):
            domain_creation_date = domain_creation_date.strftime('%Y-%m-%d')
    except Exception as e:
        print(f"Exception occurred while fetching WHOIS data: {e}")
        domain_creation_date = None

    ipinfo_api_key = None
    hosting_city = "Unknown"
    hosting_country = "Unknown"
    latitude = "Unknown"
    longitude = "Unknown"
    if ip_address:
        try:
            ipinfo_url = f'https://ipinfo.io/{ip_address}/json'
            if ipinfo_api_key:
                ipinfo_url += f'?token={ipinfo_api_key}'
            geo_response = requests.get(ipinfo_url)
            geo_data = geo_response.json()
            hosting_city = geo_data.get('city', "Unknown")
            hosting_country = geo_data.get('country', "Unknown")
            loc = geo_data.get('loc', "Unknown")
            if loc != "Unknown":
                latitude, longitude = loc.split(',')
        except requests.RequestException as e:
            print(f"Exception occurred while fetching geolocation data: {e}")

    ssl_expiry_date = get_ssl_expiry_date(parent_domain)

    screenshot_path = capture_screenshot(url)

    url_info = {
        "URL_Identifier": {
            "Redirected URL": url_redirections[-1] if url_redirections else "Unknown",
            "URL_In_Query_Status": "Valid URL" if is_valid_url(url) else "Invalid URL"
        },
        "Domain_Lookup": {
            "Base Domain": parent_domain,
            "Domain Creation Date": str(domain_creation_date) if domain_creation_date else "Unknown",
            "URL IP Resolve": ip_address,
            "Hosting Country": hosting_country,
            "Hosting City": hosting_city,
            "Latitude": latitude,
            "Longitude": longitude,
            "Hosting Provider": hosting_provider,
            "SSL Certificate Expiry Date": ssl_expiry_date.strftime('%Y-%m-%d') if ssl_expiry_date else "Unknown"
        },
        "Site_Server": {
            "URL": url_redirections[-1] if url_redirections else url,
            "Web Server": response.headers.get('Server', 'Unknown') if response else 'Unknown',
            "Site Title": site_title
        },
        "Virus_Scan": {
            "reputation": reputation,
            "categories": categories,
            "last_analysis_results": {},  
            "last_analysis_stats": analysis_stats
        },
        "Screenshot": {
            "public_view": screenshot_path
        }
    }
    return url_info

@app.post("/url-info")
async def get_info(request: URLRequest):
    url_info = get_url_info(request.url)
    return url_info

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)