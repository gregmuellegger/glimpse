#!/usr/bin/env python3
"""
Example Python Client for Glimpse API

Demonstrates Python syntax highlighting in Glimpse.
"""

import asyncio
import json
from dataclasses import dataclass
from typing import Optional
from urllib.parse import urljoin

import aiohttp


@dataclass
class SearchResult:
    """Represents a search result from Glimpse."""

    path: str
    line: int
    content: str

    def __str__(self) -> str:
        return f"{self.path}:{self.line}: {self.content}"


class GlimpseClient:
    """Async client for the Glimpse API."""

    def __init__(self, base_url: str = "http://localhost:5050"):
        self.base_url = base_url
        self._session: Optional[aiohttp.ClientSession] = None

    async def __aenter__(self) -> "GlimpseClient":
        self._session = aiohttp.ClientSession()
        return self

    async def __aexit__(self, *args) -> None:
        if self._session:
            await self._session.close()

    @property
    def session(self) -> aiohttp.ClientSession:
        if not self._session:
            raise RuntimeError("Client not initialized. Use 'async with' context.")
        return self._session

    async def get_files(self) -> list[str]:
        """Get list of all files."""
        url = urljoin(self.base_url, "/_glimpse/api/files")
        async with self.session.get(url) as response:
            response.raise_for_status()
            return await response.json()

    async def search(self, query: str) -> list[SearchResult]:
        """Search for content in files."""
        url = urljoin(self.base_url, "/_glimpse/api/search")
        params = {"q": query}

        async with self.session.get(url, params=params) as response:
            response.raise_for_status()
            data = await response.json()
            return [SearchResult(**item) for item in data]


async def main():
    """Example usage of the Glimpse client."""
    async with GlimpseClient() as client:
        # List files
        print("Files:")
        files = await client.get_files()
        for file in files[:10]:
            print(f"  - {file}")

        # Search
        print("\nSearch results for 'markdown':")
        results = await client.search("markdown")
        for result in results[:5]:
            print(f"  {result}")


if __name__ == "__main__":
    asyncio.run(main())
