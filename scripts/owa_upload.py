#!/usr/bin/env python3
"""Upload API-native JSON or ct-bench fixture JSON; stdlib only, no retries.
OWA_INGEST_KEY=... python3 scripts/owa_upload.py --url https://worker fixtures/styles01-classics.json
Use --from-stdin for an API run, {runs:[...]}, or a ct-bench record.
"""
import argparse
import json
import os
import sys
import urllib.request
import urllib.error


def normalize(doc, model):
    if 'runs' in doc:
        return doc['runs']
    if isinstance(doc.get('metrics'), list):
        return [doc]
    suite = {'Classics': 'classics', 'Speed': 'speed', 'Decode speed': 'speed', 'Long context': 'long-context'}[doc['suite']]
    evidence = doc.get('evidence', {})
    metrics = []
    for name, value in doc['metrics'].items():
        if value.get('score') is None or not value.get('n'):
            continue
        parts = name.split(' / ')
        task = parts[0].lower()
        metric = {'gsm8k': 'flexible', 'math500': 'math_verify', 'ifeval': 'prompt-strict'}.get(task, 'tok/s' if suite == 'speed' else parts[-1])
        item = {'task': task, 'metric': metric, 'score': value['score'], 'n': value['n'], 'extra': {'unit': value.get('unit', '%')}}
        if value.get('stderr') is not None:
            item['stderr'] = value['stderr']
        if suite == 'long-context':
            if value.get('status') != 'pass':
                raise ValueError('Needle fixture must explicitly record pass')
            item.update(task='needle', metric='pass', score=100, extra={'unit': '%', 'elapsed_s': value['score'], 'tokens': 194871, 'depth_percent': 60, 'note': value.get('note')})
        metrics.append(item)
    config = {**doc.get('config', {}), 'image': evidence.get('image'), 'kv': evidence.get('kv'), 'context': evidence.get('context'), 'source': evidence.get('source'), 'note': evidence.get('note')}
    if suite == 'speed':
        config['aggregation'] = 'median of 3; operator summary, original per-trial logs unavailable'
    run = {'model': model, 'engine': evidence.get('engine', doc.get('arm')), 'hardware': '2x DGX Spark (GB10, CX7)', 'suite': suite, 'recorded_at': doc['ts'], 'verification': 'measured' if suite == 'speed' else 'verified', 'config': config, 'metrics': metrics}
    if evidence.get('raw'):
        run['evidence_url'] = evidence['raw']
    # MATH500 belongs to Math; the fixed composite recombines completed tasks.
    if suite == 'classics':
        math = [m for m in metrics if m['task'] == 'math500']
        run['metrics'] = [m for m in metrics if m['task'] != 'math500']
        return [run, {**run, 'suite': 'math', 'metrics': math}]
    return [run]


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('files', nargs='*')
    parser.add_argument('--url', required=True)
    parser.add_argument('--from-stdin', action='store_true')
    parser.add_argument('--model-slug', default='deepseek-v4-1-flash-1017')
    parser.add_argument('--model-name', default='DeepSeek V4.1 Flash 1017')
    args = parser.parse_args()
    key = os.environ.get('OWA_INGEST_KEY')
    if not key:
        parser.error('Set OWA_INGEST_KEY in the environment')
    if not args.files and not args.from_stdin:
        parser.error('Supply JSON files or --from-stdin')
    if not args.url.startswith('https://') and not args.url.startswith('http://127.0.0.1:'):
        parser.error('Use HTTPS (or loopback for local tests)')
    model = {'slug': args.model_slug, 'name': args.model_name}
    docs = [json.load(open(path, encoding='utf-8')) for path in args.files]
    if args.from_stdin:
        docs.append(json.load(sys.stdin))
    runs = [run for doc in docs for run in normalize(doc, model)]
    for start in range(0, len(runs), 10):
        payload = {'runs': runs[start:start + 10]}
        req = urllib.request.Request(args.url.rstrip('/') + '/api/v1/runs/batch', data=json.dumps(payload).encode(), headers={'Authorization': 'Bearer ' + key, 'Content-Type': 'application/json', 'User-Agent': 'OpenWeightArchive-uploader/1.0'})
        try:
            with urllib.request.urlopen(req, timeout=60) as response:
                print(response.read().decode())
        except urllib.error.HTTPError as error:
            sys.exit(f'Upload failed ({error.code}): {error.read().decode()}')

if __name__ == '__main__':
    main()
