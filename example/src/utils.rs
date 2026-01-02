// Example Rust utilities
// Demonstrates Rust syntax highlighting in Glimpse

use std::collections::HashMap;
use std::fs;
use std::io::{self, BufRead};
use std::path::Path;

/// A file entry in the index
#[derive(Debug, Clone)]
pub struct FileEntry {
    pub path: String,
    pub size: u64,
    pub modified: u64,
}

/// Search result from ripgrep
#[derive(Debug)]
pub struct SearchMatch {
    pub path: String,
    pub line: usize,
    pub content: String,
}

/// File index for fast lookups
pub struct FileIndex {
    entries: HashMap<String, FileEntry>,
}

impl FileIndex {
    /// Create a new empty file index
    pub fn new() -> Self {
        Self {
            entries: HashMap::new(),
        }
    }

    /// Add a file to the index
    pub fn add(&mut self, entry: FileEntry) {
        self.entries.insert(entry.path.clone(), entry);
    }

    /// Get a file by path
    pub fn get(&self, path: &str) -> Option<&FileEntry> {
        self.entries.get(path)
    }

    /// List all files matching a pattern
    pub fn search(&self, pattern: &str) -> Vec<&FileEntry> {
        self.entries
            .values()
            .filter(|e| e.path.contains(pattern))
            .collect()
    }

    /// Get total count of files
    pub fn len(&self) -> usize {
        self.entries.len()
    }

    /// Check if index is empty
    pub fn is_empty(&self) -> bool {
        self.entries.is_empty()
    }
}

impl Default for FileIndex {
    fn default() -> Self {
        Self::new()
    }
}

/// Read lines from a file
pub fn read_lines<P>(filename: P) -> io::Result<impl Iterator<Item = String>>
where
    P: AsRef<Path>,
{
    let file = fs::File::open(filename)?;
    let reader = io::BufReader::new(file);
    Ok(reader.lines().filter_map(Result::ok))
}

/// Fuzzy match score between query and target
pub fn fuzzy_score(query: &str, target: &str) -> i32 {
    let query = query.to_lowercase();
    let target = target.to_lowercase();

    let mut score = 0;
    let mut query_idx = 0;
    let query_chars: Vec<char> = query.chars().collect();

    for (i, c) in target.chars().enumerate() {
        if query_idx < query_chars.len() && c == query_chars[query_idx] {
            // Consecutive match bonus
            score += if i > 0 && query_idx > 0 { 10 } else { 5 };
            query_idx += 1;
        }
    }

    // All characters matched bonus
    if query_idx == query_chars.len() {
        score += 20;
    }

    score
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_file_index() {
        let mut index = FileIndex::new();

        index.add(FileEntry {
            path: "src/main.rs".to_string(),
            size: 1024,
            modified: 12345,
        });

        assert_eq!(index.len(), 1);
        assert!(index.get("src/main.rs").is_some());
    }

    #[test]
    fn test_fuzzy_score() {
        assert!(fuzzy_score("main", "src/main.rs") > 0);
        assert!(fuzzy_score("xyz", "abc") == 0);
    }
}
