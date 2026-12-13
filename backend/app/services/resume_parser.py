import os
import re
from typing import Tuple, List
from pypdf import PdfReader
from docx import Document

COMMON_TECH_SKILLS = [
    "Python", "JavaScript", "TypeScript", "React", "Vue", "Angular", "Node.js", "Express",
    "FastAPI", "Django", "Flask", "SQL", "MySQL", "PostgreSQL", "MongoDB", "Redis",
    "Docker", "Kubernetes", "AWS", "Azure", "GCP", "Git", "GitHub", "Linux", "REST API",
    "GraphQL", "CI/CD", "HTML", "CSS", "Tailwind CSS", "Bootstrap", "Java", "C++", "C#",
    ".NET", "Spring Boot", "Machine Learning", "Data Analysis", "Pandas", "NumPy", "TensorFlow",
    "PyTorch", "Tableau", "Power BI", "Agile", "Scrum", "Jira", "Microservices", "Kafka"
]

def extract_text_from_pdf(file_path: str) -> str:
    text = ""
    try:
        reader = PdfReader(file_path)
        for page in reader.pages:
            page_text = page.extract_text()
            if page_text:
                text += page_text + "\n"
    except Exception as e:
        raise ValueError(f"Failed to read PDF file: {str(e)}")
    return text.strip()

def extract_text_from_docx(file_path: str) -> str:
    text = ""
    try:
        doc = Document(file_path)
        for para in doc.paragraphs:
            if para.text:
                text += para.text + "\n"
        for table in doc.tables:
            for row in table.rows:
                for cell in row.cells:
                    if cell.text:
                        text += cell.text + " "
                text += "\n"
    except Exception as e:
        raise ValueError(f"Failed to read DOCX file: {str(e)}")
    return text.strip()

def extract_resume_text(file_path: str, filename: str) -> str:
    ext = os.path.splitext(filename)[1].lower()
    if ext == ".pdf":
        return extract_text_from_pdf(file_path)
    elif ext in [".docx", ".doc"]:
        return extract_text_from_docx(file_path)
    else:
        raise ValueError(f"Unsupported file format '{ext}'. Please upload a PDF or DOCX file.")

def extract_keywords_heuristics(text: str) -> List[str]:
    found_skills = []
    text_lower = text.lower()
    for skill in COMMON_TECH_SKILLS:
        # Match word boundaries
        pattern = r"\b" + re.escape(skill.lower()) + r"\b"
        if re.search(pattern, text_lower):
            found_skills.append(skill)
    return list(dict.fromkeys(found_skills))
