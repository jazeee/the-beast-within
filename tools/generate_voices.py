#!/usr/bin/env python3
"""Synthesize the game's voice lines with Piper TTS into public/media/audio/voice-*.mp3.

Usage: python3 tools/generate_voices.py [cache_dir]

Needs `pip install piper-tts` and ffmpeg built with Rubber Band; with `pip install faster-whisper` it also picks the clearest of several takes. Voices are "john" (announcer) and "norman" (Neff), both public domain
voices trained on LibriVox recordings by Bryce Beattie: https://brycebeattie.com/files/tts/
"""
import os
import shutil
import subprocess
import sys
import tempfile
import urllib.request
import wave

from piper_tts import PiperVoice, SynthesisConfig

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, 'public', 'media', 'audio')
CACHE = sys.argv[1] if len(sys.argv) > 1 else os.path.join(ROOT, '.asset-cache')
VOICE_URL = 'https://huggingface.co/rhasspy/piper-voices/resolve/main/en/en_US/{name}/medium/'



def build_boom(*, pitch, sub, echo):
    """Builds an ffmpeg filter graph for a deep, booming voice.

    Rubber Band lowers the pitch while preserving formants and crisp transients (so consonants survive), a
    sub-octave copy adds weight underneath, then bass, a presence lift, compression and a short slap echo.
    Long hall echoes were tried and smeared final words, so the echo stays tight.
    @param pitch: pitch ratio for the main voice
    @param sub: volume of the octave-down layer
    @param echo: aecho delays|decays, e.g. '45|110:0.2|0.08'
    @returns: filter_complex string reading [0:a]
    """
    delays, decays = echo.split(':')
    return (
        f'[0:a]aresample=44100,rubberband=pitch={pitch}:formant=preserved:transients=crisp:pitchq=quality,asplit=2[main][low];'
        f'[low]rubberband=pitch=0.5:formant=shifted:pitchq=quality,lowpass=f=700,volume={sub}[sub];'
        '[main][sub]amix=inputs=2:weights=1 1:normalize=0,bass=g=8:f=100,equalizer=f=2500:t=q:w=1:g=6,highpass=f=45,'
        f'acompressor=threshold=-18dB:ratio=4:attack=5:release=120,aecho=0.8:0.5:{delays}:{decays},loudnorm=I=-13:TP=-1,apad=pad_dur=0.4'
    )


# Each speaker is a Piper voice, a length scale (>1 draws the delivery out), and booming filter graphs, deepest first. If no take of a line is understood
# at one depth, the next (slightly higher) one is tried, so clarity wins over the last bit of depth.
SPEAKERS = {
    'announcer': ('john', 1.45, [build_boom(pitch=pitch, sub=0.3, echo='60|140:0.22|0.1') for pitch in (0.82, 0.87, 0.92)]),
    'neff': ('norman', 1.5, [build_boom(pitch=pitch, sub=0.35, echo='55|130:0.22|0.1') for pitch in (0.8, 0.85, 0.9)]),
}

# Phrasings are tuned for the TTS: "The" before beast names helps short calls; it cannot say "weredragon" clearly.
LINES = {
    'powerUp': ('announcer', 'Power up!'),
    'transform': ('announcer', 'Unleash the beast within!'),
    'rise': ('announcer', 'Rise from your grave!'),
    'werewolf': ('announcer', 'The werewolf!'),
    'weredragon': ('announcer', 'Dragon of the dead!'),
    'stoneGolem': ('announcer', 'The stone golem!'),
    'hellBeast': ('announcer', 'The hell beast!'),
    'goldenWerewolf': ('announcer', 'The golden werewolf!'),
    'fury': ('announcer', 'Beast fury!'),
    'stageClear': ('announcer', 'Stage clear!'),
    'gameOver': ('announcer', 'Game over.'),
    'victory': ('announcer', 'Athena is free!'),
    'doom': ('neff', 'Welcome to your doom!'),
    'taunt': ('neff', 'You will never catch me!'),
    'rises': ('neff', 'You think you have won? Behold my true power!'),
    'neffDefeated': ('neff', 'Impossible! This cannot be!'),
}


def load_voice(name):
    os.makedirs(CACHE, exist_ok=True)
    stem = f'en_US-{name}-medium'
    for suffix in ['.onnx', '.onnx.json']:
        target = os.path.join(CACHE, stem + suffix)
        if not os.path.exists(target):
            print('downloading', stem + suffix)
            urllib.request.urlretrieve(VOICE_URL.format(name=name) + stem + suffix, target)
    return PiperVoice.load(os.path.join(CACHE, stem + '.onnx'))


def render_take(voice, effect, text, target, noise, length_scale):
    with tempfile.TemporaryDirectory() as tmp:
        raw = os.path.join(tmp, 'raw.wav')
        with wave.open(raw, 'wb') as out:
            voice.synthesize_wav(text, out, syn_config=SynthesisConfig(length_scale=length_scale, noise_scale=noise, noise_w_scale=0.5))
        trimmed = os.path.join(tmp, 'trimmed.wav')
        trim = 'silenceremove=start_periods=1:start_threshold=-55dB,areverse,silenceremove=start_periods=1:start_threshold=-60dB,areverse'
        subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', raw, '-af', trim, trimmed], check=True)
        subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', trimmed, '-filter_complex', effect, '-b:a', '96k', target], check=True)


def load_judge():
    """Returns a function scoring how closely a take's transcript matches its text, or None without faster-whisper."""
    try:
        import difflib

        import numpy
        from faster_whisper import WhisperModel
    except ImportError:
        print('faster-whisper not installed: keeping the first take of each line')
        return None
    # small.en hallucinates far less than base.en on short, heavily processed phrases.
    model = WhisperModel('small.en', device='cpu', compute_type='int8')

    def score(path, text):
        pcm = subprocess.run(['ffmpeg', '-loglevel', 'error', '-i', path, '-f', 's16le', '-ac', '1', '-ar', '16000', '-'], capture_output=True, check=True).stdout
        segments, _ = model.transcribe(numpy.frombuffer(pcm, dtype=numpy.int16).astype(numpy.float32) / 32768, beam_size=5)
        heard = ' '.join(segment.text for segment in segments)
        normalize = lambda value: ''.join(c for c in value.lower().replace('were-dragon', 'weredragon').replace('were dragon', 'weredragon').replace('wear dragon', 'weredragon') if c.isalnum() or c == ' ').split()
        return difflib.SequenceMatcher(None, normalize(heard), normalize(text)).ratio(), heard.strip()

    return score


def synthesize(voice, length_scale, effects, key, text, judge):
    target = os.path.join(OUT, f'voice-{key}.mp3')
    if judge is None:
        render_take(voice, effects[0], text, target, 0.45, length_scale)
        return
    # Piper's delivery varies from run to run; keep the deepest take a speech recogniser fully understands.
    best = (-1, None, '', 0)
    with tempfile.TemporaryDirectory() as tmp:
        for depth, effect in enumerate(effects):
            for take, noise in enumerate([0.3, 0.4, 0.45, 0.5, 0.55, 0.667]):
                path = os.path.join(tmp, f'{depth}-{take}.mp3')
                render_take(voice, effect, text, path, noise, length_scale)
                score, heard = judge(path, text)
                if score > best[0]:
                    best = (score, path, heard, depth)
                if score == 1:
                    break
            if best[0] == 1:
                break
        shutil.move(best[1], target)
    print(f'  best take {best[0]:.2f} at depth {best[3]}: heard "{best[2]}"')


if __name__ == '__main__':
    os.makedirs(OUT, exist_ok=True)
    # Optional: only regenerate the named lines, e.g. `generate_voices.py .asset-cache doom weredragon`.
    only = set(sys.argv[2:])
    voices = {speaker: (load_voice(name), length_scale, effects) for speaker, (name, length_scale, effects) in SPEAKERS.items()}
    judge = load_judge()
    for key, (speaker, text) in LINES.items():
        if only and key not in only:
            continue
        voice, length_scale, effects = voices[speaker]
        print('voice', key, '-', text)
        synthesize(voice, length_scale, effects, key, text, judge)
