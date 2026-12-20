export OPENBLAS_NUM_THREADS=1 OMP_NUM_THREADS=1
if [ -n "${YOOMLY_SRC:-}" ]; then
  export PYTHONPATH="$YOOMLY_SRC${PYTHONPATH:+:$PYTHONPATH}"
fi
. .venv/bin/activate
