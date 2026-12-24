FROM python:3.12-slim-bookworm
RUN pip install --no-cache-dir "mineru==4.5.0" && useradd -u 10001 worker
RUN mkdir -p /app
COPY --chmod=0755 worker.py deskew.py /app/
ENV MINERU_HOME=/tmp/mineru MINERU_MODEL_BASE_DIR=/models MINERU_MODEL_SOURCE=local MINERU_MODEL_ONNX_DEVICE=cpu MINERU_TABLE_DEVICE=cpu MINERU_TELEMETRY_DISABLED=1 ORT_DISABLE_TELEMETRY=1 HF_HUB_OFFLINE=1 PYTHONUNBUFFERED=1
USER worker
WORKDIR /app
ENTRYPOINT ["python","/app/worker.py"]
