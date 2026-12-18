import asyncio, sys
sys.path.insert(0, __import__("os").path.dirname(__file__))
from cdp import CDP, HOSTS
async def main():
    c = await CDP.connect()
    v = await c.send("Browser.getVersion")
    print("connected:", v.get("product"))
    t = await c.send("Target.getTargets")
    pages = [x for x in t["targetInfos"] if x["type"] == "page"]
    print("pages:", len(pages))
    for x in pages:
        host = x["url"].split("/")[2] if "//" in x["url"] else ""
        if host.endswith(HOSTS):
            print(x["targetId"], x["url"][:90], "|", x["title"][:50])
asyncio.run(main())
