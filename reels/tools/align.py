#!/usr/bin/env python3
"""Auto-sync: time every Arabic word of a reel project from its recitation audio.

Instead of tapping along in the studio, this force-aligns the project's lines
(their ayah and word ranges, in order, so repeated passages work) to the audio
with an Arabic speech model, and writes each word's start time into the project.

    python tools/align.py projects/dhaka.json --video recitation.mp4          # print the timings
    python tools/align.py projects/dhaka.json --video recitation.mp4 --write  # save them into the project

Build the lines first (studio: "Build lines from these verses", then Save .json),
and set the video's start/end there: times are measured from video.in.

Needs ffmpeg and:  pip install torch torchaudio --index-url https://download.pytorch.org/whl/cpu
                   pip install transformers soundfile numpy
The model (about 1.2 GB) downloads from Hugging Face on first run. On networks that
block Hugging Face's Xet transfer, set HF_HUB_DISABLE_XET=1.
"""
import argparse, json, os, re, subprocess, sys, tempfile, warnings

warnings.filterwarnings('ignore')
HERE = os.path.dirname(os.path.abspath(__file__))
QURAN = os.path.join(HERE, '..', 'assets', 'quran')

# Quranic marks that are not pronounced as letters (harakat, small high signs, waqf marks, tatweel)
DROP = set(range(0x064B, 0x0660)) | set(range(0x06D6, 0x06DD)) | {
    0x0640, 0x06DE, 0x06DF, 0x06E0, 0x06E1, 0x06E2, 0x06E3, 0x06E5, 0x06E6, 0x06E8, 0x06E9, 0x06EA, 0x06EB, 0x06EC, 0x06ED}


def letters(word, vocab):
    out = []
    for ch in word:
        if ch in 'ٱٰ':  # alef wasla, dagger alef
            out.append('ا')
        elif ord(ch) not in DROP and ch in vocab:
            out.append(ch)
    return ''.join(out)


def surah_text(n):
    src = open(os.path.join(QURAN, f'{n:03d}.js'), encoding='utf-8').read()
    return json.loads(src[src.index('['):src.rindex(']') + 1])  # [[arabic, english], ...]


def main():
    ap = argparse.ArgumentParser(description=__doc__.split('\n')[1])
    ap.add_argument('project')
    ap.add_argument('--video', required=True, help='the recitation video or audio file')
    ap.add_argument('--write', action='store_true', help='save the timings into the project file')
    ap.add_argument('--model', default='jonatasgrosman/wav2vec2-large-xlsr-53-arabic')
    ap.add_argument('--lead', type=float, default=0.03, help='seconds to light each word early (default 0.03)')
    a = ap.parse_args()

    project = json.load(open(a.project, encoding='utf-8'))
    segs = project.get('segments') or []
    if not segs:
        sys.exit('The project has no lines yet. Build them in the studio first.')
    v = project.get('video') or {}
    t_in, t_out = float(v.get('in') or 0), v.get('out')

    import numpy as np, soundfile as sf, torch, torchaudio
    from transformers import Wav2Vec2ForCTC, Wav2Vec2Processor

    with tempfile.TemporaryDirectory() as tmp:
        wav_path = os.path.join(tmp, 'a.wav')
        cmd = ['ffmpeg', '-v', 'error', '-y', '-ss', str(t_in), '-i', a.video]
        if t_out:
            cmd += ['-t', str(float(t_out) - t_in)]
        subprocess.run(cmd + ['-ac', '1', '-ar', '16000', wav_path], check=True)
        wav = sf.read(wav_path)[0].astype(np.float32)

    print(f'loading {a.model}…', file=sys.stderr)
    proc = Wav2Vec2Processor.from_pretrained(a.model)
    model = Wav2Vec2ForCTC.from_pretrained(a.model).eval()
    vocab = proc.tokenizer.get_vocab()
    blank, sep = proc.tokenizer.pad_token_id, vocab['|']

    chunks, step = [], 16000 * 20
    with torch.inference_mode():
        for s in range(0, len(wav), step):
            x = proc(wav[s:s + step], sampling_rate=16000, return_tensors='pt').input_values
            chunks.append(torch.log_softmax(model(x).logits[0], -1))
    em = torch.cat(chunks)
    fps = em.shape[0] / (len(wav) / 16000)

    # words of every line, in order
    texts, words = {}, []
    for si, seg in enumerate(segs):
        if seg.get('text'):
            ws = seg['text'].split()
        else:
            n = project['surah']
            texts.setdefault(n, surah_text(n))
            ws = texts[n][seg['ayah'] - 1][0].split()[seg['from'] - 1:seg['to']]
        for wi, w in enumerate(ws):
            words.append({'seg': si, 'i': wi, 'w': w, 'l': letters(w, vocab)})
    tokens, owner = [], []
    for k, w in enumerate(words):
        if k:
            tokens.append(sep); owner.append(-1)
        for ch in w['l'] or 'ا':
            tokens.append(vocab[ch]); owner.append(k)

    ali, scores = torchaudio.functional.forced_align(em[None], torch.tensor([tokens], dtype=torch.int32), blank=blank)
    spans = torchaudio.functional.merge_tokens(ali[0], scores[0].exp(), blank=blank)
    first, conf = {}, {}
    for ti, sp in enumerate(spans):
        k = owner[ti]
        if k < 0:
            continue
        first.setdefault(k, sp.start)
        conf.setdefault(k, []).append(float(sp.score))

    for seg in segs:
        seg['times'] = []
    print(f'{"line":>4} {"word":>4} {"time":>7} {"conf":>5}  text')
    for k, w in enumerate(words):
        t = round(max(0.0, first[k] / fps - a.lead), 2)
        segs[w['seg']]['times'].append(t)
        c = sum(conf[k]) / len(conf[k])
        print(f'{w["seg"] + 1:>4} {w["i"] + 1:>4} {t:7.2f} {c:5.2f}  {w["w"]}{"   <- check" if c < 0.3 else ""}')
    low = sum(1 for k in conf if sum(conf[k]) / len(conf[k]) < 0.3)
    print(f'{len(words)} words aligned, {low} with low confidence.', file=sys.stderr)

    if a.write:
        with open(a.project, 'w', encoding='utf-8') as f:
            json.dump(project, f, ensure_ascii=False, indent=1)
            f.write('\n')
        print(f'saved times into {a.project}', file=sys.stderr)


if __name__ == '__main__':
    main()
