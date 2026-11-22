
from faster_whisper import WhisperModel
import sys

# Configurar saída do terminal em UTF-8
sys.stdout.reconfigure(encoding="utf-8")
sys.stderr.reconfigure(encoding="utf-8")

# Carregar modelo Whisper
modelo = WhisperModel(
    "small",
    device="cpu",
    compute_type="int8"
)

# Verificar se recebeu o caminho do áudio
if len(sys.argv) < 2:
    print("Caminho do áudio não informado.", file=sys.stderr)
    sys.exit(1)

caminho_audio = sys.argv[1]

try:
    # Transcrever áudio em português
    segmentos, info = modelo.transcribe(
        caminho_audio,
        language="pt"
    )

    texto = " ".join(
        segmento.text.strip()
        for segmento in segmentos
    )

    print(texto)

except Exception as erro:
    print(f"Erro na transcrição: {erro}", file=sys.stderr)
    sys.exit(1)
