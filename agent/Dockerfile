# Selam voice agent for LiveKit Cloud (built by `lk agent create` / `lk agent deploy`)
ARG PYTHON_VERSION=3.13
FROM python:${PYTHON_VERSION}-slim
ENV PYTHONUNBUFFERED=1
RUN useradd --uid 10001 --create-home appuser
WORKDIR /app
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt
COPY selam_agent.py .
USER appuser
# fetch the voice-activity model into the image so calls start fast
RUN python selam_agent.py download-files
CMD ["python", "selam_agent.py", "start"]
