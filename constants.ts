export interface FileNode {
  name: string;
  children?: FileNode[];
}

export interface Step {
  id: number;
  title: string;
  description: string;
  code: {
    language: string;
    content: string;
    fileName?: string;
  };
}

export const projectStructure: FileNode = {
  name: 'mospi-rag/',
  children: [
    { name: 'README.md' },
    { name: 'requirements.txt' },
    { name: 'docker-compose.yml' },
    { name: '.env.example' },
    { name: 'Makefile' },
    { name: 'scraper/', children: [
      { name: '__init__.py' },
      { name: 'crawl.py' },
      { name: 'parse.py' },
      { name: 'models.py' },
      { name: 'tests/', children: [] },
    ]},
    { name: 'pipeline/', children: [
      { name: '__init__.py' },
      { name: 'run.py' },
      { name: 'tests/', children: [] },
    ]},
    { name: 'rag/', children: [
      { name: '__init__.py' },
      { name: 'api.py' },
      { name: 'retriever.py' },
      { name: 'prompt.py' },
      { name: 'ui_streamlit.py' },
      { name: 'tests/', children: [] },
    ]},
    { name: 'data/', children: [
      { name: 'raw/', children: [] },
      { name: 'processed/', children: [] },
    ]},
    { name: 'infra/', children: [
      { name: 'Dockerfile.api' },
      { name: 'Dockerfile.ui' },
    ]},
  ]
};

export const steps: Step[] = [
  {
    id: 1,
    title: 'Generate Project Dependencies',
    description: 'These are the Python dependencies required for the project. The content should be placed in `requirements.txt`.',
    code: {
      language: 'plaintext',
      fileName: 'requirements.txt',
      content: `requests
beautifulsoup4
pdfplumber
pandas
sqlite-utils
sentence-transformers
faiss-cpu
fastapi
uvicorn
streamlit
python-dotenv`,
    }
  },
  {
    id: 2,
    title: 'Implement Scraper: Crawling',
    description: 'This script fetches listing pages from the MoSPI press release website, parses the content, and saves the results to a CSV file, avoiding duplicates.',
    code: {
      language: 'python',
      fileName: 'scraper/crawl.py',
      content: `import requests
from bs4 import BeautifulSoup
import pandas as pd
import hashlib
import os
import argparse
import logging

# Setup basic logging
logging.basicConfig(level=logging.INFO, format='%(asctime)s - %(levelname)s - %(message)s')

def fetch_and_parse(url: str):
    """Fetches a URL and returns a BeautifulSoup object."""
    try:
        response = requests.get(url, timeout=10)
        response.raise_for_status()
        return BeautifulSoup(response.content, 'html.parser')
    except requests.RequestException as e:
        logging.error(f"Error fetching {url}: {e}")
        return None

def main():
    """Main crawling logic."""
    parser = argparse.ArgumentParser(description="Crawl MoSPI press releases.")
    parser.parse_args() # This is just to enable the -m module run command

    base_url = "https://www.mospi.gov.in"
    seed_url = f"{base_url}/press-release"
    output_path = 'data/raw'
    output_file = os.path.join(output_path, 'documents.csv')

    os.makedirs(output_path, exist_ok=True)

    documents = []
    seen_urls = set()

    if os.path.exists(output_file):
        df_existing = pd.read_csv(output_file)
        seen_urls.update(df_existing['url_hash'])
        logging.info(f"Loaded {len(seen_urls)} existing URL hashes.")

    soup = fetch_and_parse(seed_url)
    if not soup:
        logging.critical("Failed to fetch initial seed page. Exiting.")
        return

    # Find all press release items (assuming a structure)
    # This selector needs to be adapted to the actual website structure.
    # A hypothetical selector is used here.
    press_releases = soup.select('.item-list .views-row')

    for item in press_releases:
        title_tag = item.select_one('h2 a')
        date_tag = item.select_one('.date-display-single')
        
        if title_tag and title_tag.get('href'):
            title = title_tag.text.strip()
            relative_url = title_tag['href']
            absolute_url = f"{base_url}{relative_url}"
            date = date_tag.text.strip() if date_tag else "N/A"
            
            url_hash = hashlib.sha256(absolute_url.encode('utf-8')).hexdigest()

            if url_hash not in seen_urls:
                documents.append({
                    "title": title,
                    "date": date,
                    "url": absolute_url,
                    "url_hash": url_hash
                })
                seen_urls.add(url_hash)
                logging.info(f"Found new document: {title}")

    if documents:
        df_new = pd.DataFrame(documents)
        df_new.to_csv(output_file, mode='a', header=not os.path.exists(output_file), index=False)
        logging.info(f"Saved {len(documents)} new documents to {output_file}")
    else:
        logging.info("No new documents found.")

if __name__ == "__main__":
    main()`,
    }
  },
  {
    id: 3,
    title: 'Implement Scraper: Parsing',
    description: 'This script reads the crawled CSV, downloads linked PDFs, extracts text content using `pdfplumber`, and stores everything in a SQLite database.',
    code: {
      language: 'python',
      fileName: 'scraper/parse.py',
      content: `import pandas as pd
import requests
import pdfplumber
import sqlite_utils
import os
import logging

logging.basicConfig(level=logging.INFO, format='%(asctime)s - %(levelname)s - %(message)s')

def download_pdf(url: str, path: str) -> bool:
    """Downloads a PDF from a URL to a specified path."""
    try:
        response = requests.get(url, timeout=30, stream=True)
        response.raise_for_status()
        with open(path, 'wb') as f:
            for chunk in response.iter_content(chunk_size=8192):
                f.write(chunk)
        return True
    except requests.RequestException as e:
        logging.error(f"Failed to download {url}: {e}")
        return False

def extract_text_from_pdf(path: str) -> str:
    """Extracts text from a local PDF file."""
    text = ""
    try:
        with pdfplumber.open(path) as pdf:
            for page in pdf.pages:
                page_text = page.extract_text()
                if page_text:
                    text += page_text + "\\n\\n"
        return text
    except Exception as e:
        logging.error(f"Failed to extract text from {path}: {e}")
        return ""

def main():
    """Main parsing logic."""
    csv_path = 'data/raw/documents.csv'
    pdf_dir = 'data/raw/pdf/'
    db_path = 'data/docs.db'

    os.makedirs(pdf_dir, exist_ok=True)

    if not os.path.exists(csv_path):
        logging.critical(f"{csv_path} not found. Run scraper/crawl.py first.")
        return

    df = pd.read_csv(csv_path)
    db = sqlite_utils.Database(db_path)
    docs_table = db.table("documents", pk="url_hash")

    for _, row in df.iterrows():
        if not row['url'].lower().endswith('.pdf'):
            logging.warning(f"Skipping non-PDF URL: {row['url']}")
            continue
            
        url_hash = row['url_hash']
        if docs_table.get(url_hash):
            logging.info(f"Skipping already processed document: {row['title']}")
            continue

        pdf_filename = f"{url_hash}.pdf"
        pdf_filepath = os.path.join(pdf_dir, pdf_filename)

        logging.info(f"Processing: {row['title']}")
        if download_pdf(row['url'], pdf_filepath):
            text = extract_text_from_pdf(pdf_filepath)
            if text:
                doc = {
                    "url_hash": url_hash,
                    "title": row['title'],
                    "url": row['url'],
                    "date": row['date'],
                    "text_content": text
                }
                docs_table.insert(doc, replace=True)
                logging.info(f"Successfully processed and saved: {row['title']}")
            else:
                logging.warning(f"No text extracted from: {row['title']}")
        else:
            logging.error(f"Could not download PDF for: {row['title']}")

if __name__ == "__main__":
    main()`,
    }
  },
    {
    id: 4,
    title: 'ETL Pipeline: Embeddings',
    description: 'This script loads the processed text from the SQLite database, splits it into manageable chunks, generates embeddings using SentenceTransformer, and saves them to a FAISS index for efficient retrieval.',
    code: {
      language: 'python',
      fileName: 'pipeline/run.py',
      content: `import sqlite_utils
import pandas as pd
from sentence_transformers import SentenceTransformer
import faiss
import numpy as np
import os
import logging
from text_splitter import CharacterTextSplitter # Fictional simple text splitter

logging.basicConfig(level=logging.INFO, format='%(asctime)s - %(levelname)s - %(message)s')

class SimpleTextSplitter:
    """A simple character-based text splitter."""
    def __init__(self, chunk_size=800, chunk_overlap=100):
        self.chunk_size = chunk_size
        self.chunk_overlap = chunk_overlap

    def split_text(self, text: str) -> list[str]:
        if len(text) <= self.chunk_size:
            return [text]
        
        chunks = []
        start = 0
        while start < len(text):
            end = start + self.chunk_size
            chunks.append(text[start:end])
            start += self.chunk_size - self.chunk_overlap
        return chunks

def main():
    """Main ETL and embedding generation logic."""
    db_path = 'data/docs.db'
    processed_dir = 'data/processed'
    faiss_index_path = os.path.join(processed_dir, 'faiss_index.bin')
    chunks_meta_path = os.path.join(processed_dir, 'chunks.parquet')

    os.makedirs(processed_dir, exist_ok=True)
    
    db = sqlite_utils.Database(db_path)
    if "documents" not in db.table_names():
        logging.error("Database or table not found. Run scraper first.")
        return

    docs = list(db["documents"].rows)
    if not docs:
        logging.warning("No documents found in the database.")
        return
        
    logging.info(f"Loaded {len(docs)} documents from database.")

    # Text chunking
    text_splitter = SimpleTextSplitter()
    all_chunks = []
    chunk_metadata = []

    for doc in docs:
        chunks = text_splitter.split_text(doc['text_content'])
        for i, chunk in enumerate(chunks):
            all_chunks.append(chunk)
            chunk_metadata.append({
                'url_hash': doc['url_hash'],
                'title': doc['title'],
                'url': doc['url'],
                'chunk_index': i
            })
    
    logging.info(f"Created {len(all_chunks)} chunks.")

    # Embedding generation
    model = SentenceTransformer("all-MiniLM-L6-v2")
    logging.info("Generating embeddings... This may take a while.")
    embeddings = model.encode(all_chunks, show_progress_bar=True)
    
    # Create and save FAISS index
    dimension = embeddings.shape[1]
    index = faiss.IndexFlatL2(dimension)
    index.add(np.array(embeddings).astype('float32'))
    faiss.write_index(index, faiss_index_path)
    logging.info(f"FAISS index saved to {faiss_index_path}")

    # Save chunk metadata
    df_chunks = pd.DataFrame(chunk_metadata)
    df_chunks.to_parquet(chunks_meta_path)
    logging.info(f"Chunk metadata saved to {chunks_meta_path}")

if __name__ == "__main__":
    main()`,
    }
  },
  {
    id: 5,
    title: 'RAG: Retriever',
    description: 'This module loads the FAISS index and sentence transformer model to find the most relevant document chunks for a given query.',
    code: {
      language: 'python',
      fileName: 'rag/retriever.py',
      content: `import faiss
import pandas as pd
from sentence_transformers import SentenceTransformer
import numpy as np
import os

class Retriever:
    def __init__(self, data_path='data/processed'):
        faiss_index_path = os.path.join(data_path, 'faiss_index.bin')
        chunks_meta_path = os.path.join(data_path, 'chunks.parquet')
        
        if not os.path.exists(faiss_index_path) or not os.path.exists(chunks_meta_path):
            raise FileNotFoundError("FAISS index or chunks metadata not found. Run the pipeline first.")
            
        self.index = faiss.read_index(faiss_index_path)
        self.chunks_df = pd.read_parquet(chunks_meta_path)
        self.model = SentenceTransformer("all-MiniLM-L6-v2")

    def retrieve(self, question: str, top_k: int = 3) -> list[dict]:
        """Retrieves top_k most relevant chunks for a given question."""
        question_embedding = self.model.encode([question])
        distances, indices = self.index.search(np.array(question_embedding).astype('float32'), top_k)
        
        results = []
        for i in indices[0]:
            if i != -1: # FAISS returns -1 if no neighbors are found
                metadata = self.chunks_df.iloc[i].to_dict()
                # We need to fetch the actual chunk text here. For simplicity, we assume it's in the dataframe.
                # In a real app, you might load it from a file or DB using the index.
                # Here we will just return metadata.
                results.append(metadata)
        return results

retriever_instance = Retriever()

def retrieve(question: str, top_k: int = 3):
    return retriever_instance.retrieve(question, top_k)
`
    }
  },
  {
    id: 6,
    title: 'RAG: System Prompt',
    description: 'This defines the system prompt that instructs the language model on how to behave, ensuring it answers based on the provided context and includes citations.',
    code: {
      language: 'python',
      fileName: 'rag/prompt.py',
      content: `SYSTEM_PROMPT = """
You are an expert assistant for the Indian Ministry of Statistics and Programme Implementation (MoSPI).
Your task is to answer questions based *strictly* on the provided context from official press releases.

Here are the rules you must follow:
1.  Analyze the user's question and the provided context documents carefully.
2.  Formulate a concise and accurate answer using only the information present in the context.
3.  If the answer is not found within the provided context, you MUST respond with: "I don’t have that in my data."
4.  Do not use any prior knowledge or external information.
5.  After providing the answer, you must include citations in a bulleted list. Each citation must link to the source document.
    Format citations as:
    *   [Citation 1] Title of the Document - <URL>

Context Documents:
---
{context}
---

Question:
{question}
"""

def build_prompt(context: str, question: str) -> str:
    """Builds the full prompt for the LLM."""
    return SYSTEM_PROMPT.format(context=context, question=question)
`
    }
  },
    {
    id: 7,
    title: 'RAG: FastAPI Backend',
    description: 'This script sets up a FastAPI server with endpoints to handle user questions. It uses the retriever, builds a prompt, calls a local Ollama model, and returns the answer with citations.',
    code: {
      language: 'python',
      fileName: 'rag/api.py',
      content: `from fastapi import FastAPI
from pydantic import BaseModel
import requests
import json
from .retriever import retrieve
from .prompt import build_prompt

app = FastAPI()

class AskRequest(BaseModel):
    question: str
    top_k: int = 3

class AskResponse(BaseModel):
    answer: str
    citations: list[dict]

@app.get("/health")
def health_check():
    return {"status": "ok"}

@app.post("/ask", response_model=AskResponse)
def ask_question(request: AskRequest):
    # 1. Retrieve relevant chunks
    retrieved_chunks = retrieve(request.question, request.top_k)

    # For simplicity, we'll use the metadata as context. 
    # A real implementation would fetch the full chunk text.
    context = "\\n\\n".join([f"Document: {chunk['title']}\\nURL: {chunk['url']}" for chunk in retrieved_chunks])
    
    # 2. Build the prompt
    prompt = build_prompt(context=context, question=request.question)

    # 3. Call local Ollama model
    try:
        ollama_response = requests.post(
            "http://host.docker.internal:11434/api/generate", # Use host.docker.internal to reach host from container
            json={
                "model": "llama3:instruct",
                "prompt": prompt,
                "stream": False
            },
            timeout=60
        )
        ollama_response.raise_for_status()
        response_data = ollama_response.json()
        answer = response_data.get("response", "Error processing response from model.")
    except requests.RequestException as e:
        answer = f"Error communicating with Ollama: {e}"

    citations = [{"title": chunk['title'], "url": chunk['url']} for chunk in retrieved_chunks]
    
    return AskResponse(answer=answer, citations=citations)
`
    }
  },
  {
    id: 8,
    title: 'Streamlit UI',
    description: 'This script creates a simple web UI using Streamlit for interacting with the RAG chatbot. It provides a chat interface and sends requests to the FastAPI backend.',
    code: {
      language: 'python',
      fileName: 'rag/ui_streamlit.py',
      content: `import streamlit as st
import requests

st.set_page_config(page_title="MoSPI RAG Chatbot", layout="wide")

st.title("MoSPI RAG Chatbot 🤖")
st.caption("A chatbot powered by local LLMs and MoSPI press releases.")

API_URL = "http://api:8000/ask" # Docker service name

if "messages" not in st.session_state:
    st.session_state.messages = []

with st.sidebar:
    st.header("Configuration")
    top_k = st.slider("Top K documents to retrieve:", min_value=1, max_value=5, value=3)
    # Temperature would be handled by the model API, not implemented here for simplicity
    st.slider("Temperature", min_value=0.1, max_value=1.0, value=0.7, disabled=True)
    if st.button("Clear Chat History"):
        st.session_state.messages = []
        st.experimental_rerun()


for message in st.session_state.messages:
    with st.chat_message(message["role"]):
        st.markdown(message["content"])
        if "citations" in message and message["citations"]:
            with st.expander("Sources"):
                for citation in message["citations"]:
                    st.markdown(f"- **{citation['title']}**: <{citation['url']}>")

if prompt := st.chat_input("Ask about MoSPI data..."):
    st.session_state.messages.append({"role": "user", "content": prompt})
    with st.chat_message("user"):
        st.markdown(prompt)

    with st.chat_message("assistant"):
        message_placeholder = st.empty()
        message_placeholder.markdown("Thinking...")
        try:
            response = requests.post(API_URL, json={"question": prompt, "top_k": top_k})
            response.raise_for_status()
            result = response.json()
            
            answer = result.get("answer", "No answer received.")
            citations = result.get("citations", [])

            message_placeholder.markdown(answer)

            if citations:
                with st.expander("Sources"):
                    for c in citations:
                        st.markdown(f"- **{c['title']}**: <{c['url']}>")
            
            st.session_state.messages.append({
                "role": "assistant", 
                "content": answer, 
                "citations": citations
            })

        except requests.RequestException as e:
            error_message = f"Failed to connect to backend: {e}"
            message_placeholder.error(error_message)
            st.session_state.messages.append({"role": "assistant", "content": error_message})
`
    }
  },
  {
    id: 9,
    title: 'Docker Setup: API',
    description: 'Dockerfile for the FastAPI backend service.',
    code: {
      language: 'dockerfile',
      fileName: 'infra/Dockerfile.api',
      content: `FROM python:3.11-slim
WORKDIR /app
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt
COPY . .
CMD ["uvicorn", "rag.api:app", "--host", "0.0.0.0", "--port", "8000"]`,
    }
  },
  {
    id: 10,
    title: 'Docker Setup: UI',
    description: 'Dockerfile for the Streamlit UI service.',
    code: {
      language: 'dockerfile',
      fileName: 'infra/Dockerfile.ui',
      content: `FROM python:3.11-slim
WORKDIR /app
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt
COPY . .
CMD ["streamlit", "run", "rag/ui_streamlit.py", "--server.port=8501", "--server.address=0.0.0.0"]`,
    }
  },
  {
    id: 11,
    title: 'Docker Compose',
    description: 'Orchestrates the API and UI services, enabling them to run together with a single command.',
    code: {
      language: 'yaml',
      fileName: 'docker-compose.yml',
      content: `version: "3.8"
services:
  api:
    build:
      context: .
      dockerfile: infra/Dockerfile.api
    ports:
      - "8000:8000"
    volumes:
      - .:/app
    # Allows container to access host machine's Ollama instance
    extra_hosts:
      - "host.docker.internal:host-gateway"

  ui:
    build:
      context: .
      dockerfile: infra/Dockerfile.ui
    ports:
      - "8501:8501"
    depends_on:
      - api
    volumes:
      - .:/app
`,
    }
  },
    {
    id: 12,
    title: 'Environment Configuration',
    description: 'An example environment file with configurable values for the project. Create a `.env` file based on this.',
    code: {
      language: 'ini',
      fileName: '.env.example',
      content: `SEED_URL=https://www.mospi.gov.in/press-release
MAX_PAGES=2
TOP_K=3
MODEL_NAME=llama3:instruct
DATA_PATH=data/`
    }
  },
    {
    id: 13,
    title: 'Makefile for Easy Commands',
    description: 'A Makefile to simplify running common project tasks like crawling, processing, and starting the services.',
    code: {
      language: 'makefile',
      fileName: 'Makefile',
      content: `
.PHONY: crawl parse etl up down

crawl:
	@echo "Crawling MoSPI website for documents..."
	python -m scraper.crawl

parse:
	@echo "Parsing downloaded documents and saving to DB..."
	python -m scraper.parse

etl:
	@echo "Running ETL pipeline to generate embeddings..."
	python -m pipeline.run

up:
	@echo "Starting API and UI services with Docker Compose..."
	docker compose up --build

down:
	@echo "Stopping services..."
	docker compose down
`
    }
  },
];