import socket, json, sys

WRAP = (
    "import io, sys, traceback, contextlib\n"
    "_buf = io.StringIO()\n"
    "with contextlib.redirect_stdout(_buf):\n"
    "    try:\n"
    "        exec(compile(_BODY, '<s>', 'exec'), globals())\n"
    "    except Exception:\n"
    "        traceback.print_exc(file=_buf)\n"
    "print(_buf.getvalue())\n"
)


def run(code, timeout=1800):
    s = socket.create_connection(("127.0.0.1", 9876), timeout=timeout)
    s.sendall(json.dumps({"type": "execute_code", "params": {"code": code}}).encode())
    buf = b""
    while True:
        c = s.recv(1 << 20)
        if not c:
            break
        buf += c
        try:
            json.loads(buf)
            break
        except Exception:
            pass
    s.close()
    return json.loads(buf)


if __name__ == "__main__":
    body = open(sys.argv[1], encoding="utf-8").read()
    code = "_BODY = " + repr(body) + "\n" + WRAP
    r = run(code)
    out = r.get("result", {})
    if isinstance(out, dict):
        print(out.get("result") or out.get("output") or json.dumps(r, ensure_ascii=False)[:4000])
    else:
        print(json.dumps(r, ensure_ascii=False)[:4000])
