#!/usr/bin/env python3
"""
Script to extract bollard URLs with country and continent information from HTML.
Takes a URL as argument and outputs structured JSON data.

Usage:
    python extract_bollards.py <url>
    python extract_bollards.py file://bollards.html  # for local file
"""

import sys
import json
import re
import argparse
from urllib.parse import urlparse
from urllib.request import urlopen
from bs4 import BeautifulSoup


def fetch_html(url):
    """Fetch HTML content from URL or local file."""
    parsed_url = urlparse(url)
    
    if parsed_url.scheme in ['http', 'https']:
        with urlopen(url) as response:
            return response.read().decode('utf-8')
    elif parsed_url.scheme == 'file' or not parsed_url.scheme:
        # Handle local file
        file_path = parsed_url.path if parsed_url.path else url
        with open(file_path, 'r', encoding='utf-8') as f:
            return f.read()
    else:
        raise ValueError(f"Unsupported URL scheme: {parsed_url.scheme}")


def extract_bollards(html_content):
    """Extract bollard data from HTML content."""
    soup = BeautifulSoup(html_content, 'html.parser')
    
    bollards_data = []
    current_continent = None
    
    # Find the search results container
    search_results = soup.find('div', id='search-results')
    if not search_results:
        print("Warning: Could not find search-results container", file=sys.stderr)
        return []
    
    # Process all elements in the search results
    for element in search_results.find_all(['div']):
        # Check if this is a continent header
        if 'text-3xl' in element.get('class', []) and 'font-bold' in element.get('class', []):
            current_continent = element.get_text(strip=True)
            continue
        
        # Check if this element contains bollard data
        if 'text-white' in element.get('class', []) and 'text-md' in element.get('class', []):
            # Extract country from the span with font-bold class
            country_span = element.find('span', class_='font-bold')
            country = country_span.get_text(strip=True) if country_span else None
            
            # Extract Google Maps URL
            maps_link = element.find('a', href=True)
            maps_url = maps_link['href'] if maps_link else None
            
            # Extract image URL (bollard image)
            img = element.find('img')
            image_url = img['src'] if img else None
            
            # Extract additional location info (if present)
            location_divs = element.find_all('div')
            additional_location = None
            for div in location_divs:
                if div.get('class') is None or 'text-center' in div.get('class', []):
                    text = div.get_text(strip=True)
                    if text and text not in [country, current_continent]:
                        additional_location = text
                        break
            
            # Only add if we have essential data
            if current_continent and (country or maps_url):
                bollard_entry = {
                    'continent': current_continent,
                    'country': country,
                    'maps_url': maps_url,
                    'image_url': image_url,
                    'additional_location': additional_location
                }
                
                # Remove None values for cleaner output
                bollard_entry = {k: v for k, v in bollard_entry.items() if v is not None}
                
                bollards_data.append(bollard_entry)
    
    return bollards_data


def main():
    parser = argparse.ArgumentParser(
        description='Extract bollard URLs with country and continent information from HTML'
    )
    parser.add_argument('url', help='URL to fetch (http/https) or local file path')
    parser.add_argument(
        '--output', '-o', 
        help='Output file path (default: stdout)',
        default=None
    )
    parser.add_argument(
        '--pretty', '-p',
        action='store_true',
        help='Pretty print JSON output'
    )
    
    args = parser.parse_args()
    
    try:
        # Fetch HTML content
        print(f"Fetching content from: {args.url}", file=sys.stderr)
        html_content = fetch_html(args.url)
        
        # Extract bollard data
        print("Extracting bollard data...", file=sys.stderr)
        bollards = extract_bollards(html_content)
        
        print(f"Found {len(bollards)} bollard entries", file=sys.stderr)
        
        # Prepare output
        output_data = {
            'source_url': args.url,
            'total_entries': len(bollards),
            'bollards': bollards
        }
        
        # Format JSON output
        json_output = json.dumps(
            output_data, 
            indent=2 if args.pretty else None,
            ensure_ascii=False
        )
        
        # Write output
        if args.output:
            with open(args.output, 'w', encoding='utf-8') as f:
                f.write(json_output)
            print(f"Output written to: {args.output}", file=sys.stderr)
        else:
            print(json_output)
            
    except Exception as e:
        print(f"Error: {e}", file=sys.stderr)
        sys.exit(1)


if __name__ == '__main__':
    main()
