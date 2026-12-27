# 기상청 초단기예보(6시간) → jeju/kma6.json (인증키는 GitHub 비밀값 KMA_KEY)
import os, json, urllib.request, urllib.parse, datetime
KEY = os.environ["KMA_KEY"]
REG = {"north": (52, 38), "east": (60, 37), "south": (53, 33), "west": (47, 36), "halla": (53, 35)}
kst = datetime.datetime.utcnow() + datetime.timedelta(hours=9)
b = kst - datetime.timedelta(minutes=45)
base_date, base_time = b.strftime("%Y%m%d"), b.strftime("%H") + "30"
out = {"at": kst.strftime("%Y-%m-%dT%H:%M"), "base": base_date + base_time, "r": {}}
for rid, (nx, ny) in REG.items():
    q = urllib.parse.urlencode({"serviceKey": KEY, "pageNo": 1, "numOfRows": 60, "dataType": "JSON",
                                "base_date": base_date, "base_time": base_time, "nx": nx, "ny": ny})
    url = "https://apis.data.go.kr/1360000/VilageFcstInfoService_2.0/getUltraSrtFcst?" + q
    for i in range(3):
        try:
            j = json.load(urllib.request.urlopen(url, timeout=20)); break
        except Exception as e:
            err = e
    else:
        raise SystemExit("기상청 호출 실패 %s: %s" % (rid, err))
    if j["response"]["header"]["resultCode"] != "00":
        raise SystemExit("기상청 오류 %s: %s" % (rid, j["response"]["header"]["resultMsg"]))
    by = {}
    for o in j["response"]["body"]["items"]["item"]:
        by.setdefault(o["fcstDate"] + o["fcstTime"], {})[o["category"]] = o["fcstValue"]
    out["r"][rid] = [{"t": k, "pty": int(v.get("PTY", 0)), "sky": int(v.get("SKY", 1)), "rn": v.get("RN1", ""),
                      "tmp": float(v.get("T1H", 0))} for k, v in sorted(by.items())][:6]
p = os.path.join(os.path.dirname(__file__), "..", "..", "jeju", "kma6.json")
json.dump(out, open(p, "w"), ensure_ascii=False, separators=(",", ":"))
print("저장", out["base"], {k: len(v) for k, v in out["r"].items()})
