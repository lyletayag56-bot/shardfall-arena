"""python make.py <where the files go> [hero ...]   makes the heroes' figures (heroes/*.py) into models/<hero>.fig"""
import sys, os, time, importlib
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
if __name__ == '__main__':
    out, ks = sys.argv[1], sys.argv[2:] or sorted(x[:-3] for x in os.listdir(os.path.dirname(os.path.abspath(__file__)) + '/heroes') if x.endswith('.py') and x[0] != '_'); os.makedirs(out, exist_ok=True)
    for k in ks: t = time.time(); importlib.import_module('heroes.' + k).make().write(f'{out}/{k}.fig'); print('  %.0f s' % (time.time() - t))
