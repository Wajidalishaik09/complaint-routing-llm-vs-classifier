# Reproducible environment for the complaint-routing experiments.
#
# The image pins Python and every library to the versions used to produce the
# results in results/. Data is NOT baked in: the raw CFPB exports are 3.4 GB
# and the training pool 346 MB, so both are mounted at run time and rebuilt
# from the public archive by src/02_filter.py and src/03_split.py.
#
# Note on numerical reproducibility: results were produced on arm64 (Apple M4).
# BLAS implementations differ between architectures, so figures may differ in
# the fourth decimal place when run on amd64. The experimental design — the
# sealed test set, the fixed seed — is reproducible exactly; the floating-point
# arithmetic is not guaranteed to be bit-identical across architectures.

# Authoring environment was Python 3.13.9. Pinned to the 3.13 line rather than
# the exact patch: the numerical libraries that determine every result are
# pinned exactly in requirements.txt, and CPython patch releases do not change
# their output. Using the minor-version tag also avoids the build breaking when
# a patch tag is retired.
FROM python:3.13-slim

ENV PYTHONUNBUFFERED=1 \
    PYTHONDONTWRITEBYTECODE=1 \
    PIP_NO_CACHE_DIR=1

WORKDIR /app

# Dependencies first, so edits to src/ do not invalidate the cached layer.
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

COPY src/ ./src/

# Mounted at run time:
#   /app/data     raw exports, interim, splits
#   /app/results  tables and figures written back to the host
#   /app/notes    logbook, decisions, checksums
VOLUME ["/app/data", "/app/results", "/app/notes"]

CMD ["python", "-c", "import sklearn, pandas, numpy; \
print('scikit-learn', sklearn.__version__); \
print('pandas      ', pandas.__version__); \
print('numpy       ', numpy.__version__); \
print(); \
print('Environment ready. Run a stage, for example:'); \
print('  docker compose run --rm pipeline python src/02_filter.py')"]
