from pathlib import Path
from datetime import datetime
from zoneinfo import ZoneInfo
from collections import Counter
import base64, json, re, secrets, shutil, string, zipfile

OUT=Path(__file__).parent
SOURCE=OUT/'SanVIST账户开通与设备绑定审批PRD.md'
EXPORTS=Path('/Users/very/.codex/visualizations/2026/11/25/01a21092-17a5-7cb1-92d4-1caac1928148/exports')
now=datetime.now(ZoneInfo('Asia/Shanghai')).strftime('%Y%m%d%H%M%S')
used=set()
def uid():
    while True:
        value=now+'-'+''.join(secrets.choice(string.ascii_lowercase+string.digits) for _ in range(7))
        if value not in used:
            used.add(value); return value
def block(typ,children=None,**kw):
    ident=uid()
    obj={'Type':typ,'ID':ident,'Properties':{'id':ident,'updated':now},**kw}
    if children is not None:obj['Children']=children
    return obj
def inline(s):
    result=[]
    for part in re.split(r'(https?://[^\s]+)',s):
        if not part:continue
        if part.startswith(('https://','http://')):
            result.append({'Type':'NodeTextMark','TextMarkType':'a','TextMarkAHref':part,'TextMarkTextContent':part})
        else:result.append({'Type':'NodeText','Data':part})
    return result
def para(s):return block('NodeParagraph',inline(s))
def image(alt,dest):
    children=[{'Type':'NodeBang'},{'Type':'NodeOpenBracket'},{'Type':'NodeLinkText','Data':alt},{'Type':'NodeCloseBracket'},{'Type':'NodeOpenParen'},{'Type':'NodeLinkDest','Data':dest},{'Type':'NodeCloseParen'}]
    return block('NodeParagraph',[{'Type':'NodeImage','Data':'span','Children':children}])
def row(cells,head=False):return {'Type':'NodeTableRow','Data':'tr','Children':[{'Type':'NodeTableCell','Data':'th' if head else 'td','Children':inline(c)} for c in cells]}

lines=SOURCE.read_text().splitlines(); title=lines[0][2:]; children=[];i=1
while i<len(lines):
    s=lines[i].strip()
    if not s:i+=1;continue
    if s.startswith('#'):
        m=re.match(r'(#{1,6}) (.*)',s);assert m
        children.append(block('NodeHeading',inline(m[2]),HeadingLevel=len(m[1])));i+=1;continue
    if s.startswith('|'):
        rows=[]
        while i<len(lines) and lines[i].strip().startswith('|'):
            cells=[c.strip() for c in lines[i].strip().strip('|').split('|')]
            if not all(re.fullmatch(r':?-+:?',c) for c in cells):rows.append(cells)
            i+=1
        n=len(rows[0]);assert all(len(r)==n for r in rows)
        table=block('NodeTable',[{'Type':'NodeTableHead','Data':'thead','Children':[row(rows[0],True)]}]+[row(r) for r in rows[1:]],TableAligns=[0]*n)
        children.append(table);continue
    m=re.fullmatch(r'!\[(.*?)\]\((.*?)\)',s)
    if m:children.append(image(m[1],m[2]));i+=1;continue
    if re.match(r'(- |\d+\. )',s):
        ordered=not s.startswith('- ');items=[];start=int(s.split('.')[0]) if ordered else 0
        while i<len(lines):
            text=lines[i].strip();m=re.match(r'\d+\. (.*)',text) if ordered else re.match(r'- (.*)',text)
            if not m:break
            marker=(str(start+len(items))+'.') if ordered else '*'
            ld={'Typ':1,'Delimiter':46,'Num':start+len(items),'Marker':base64.b64encode(marker.encode()).decode()} if ordered else {'BulletChar':42,'Marker':'Kg=='}
            items.append(block('NodeListItem',[para(m[1])],ListData=ld));i+=1
        children.append(block('NodeList',items,ListData={'Typ':1,'Start':start,'Delimiter':46} if ordered else {}));continue
    children.append(para(s));i+=1

doc=block('NodeDocument',children,Spec='2')
doc['Properties'].update({'title':title,'type':'doc','icon':'1f4cb'})
sy=OUT/(doc['ID']+'.sy')
sy.write_text(json.dumps(doc,ensure_ascii=False,indent=2)+'\n')
images=[m[1] for m in re.findall(r'!\[(.*?)\]\((.*?)\)',SOURCE.read_text())]
for dest in images:
    src=EXPORTS/Path(dest).name
    assert src.exists()
    shutil.copy2(src,OUT/dest)

counts=Counter();ids=set();destinations=[]
blocktypes={'NodeDocument','NodeHeading','NodeParagraph','NodeList','NodeListItem','NodeTable'}
def check(n,parent=None):
    counts[n['Type']]+=1
    if n['Type'] in blocktypes:
        assert re.fullmatch(r'\d{14}-[a-z0-9]{7}',n['ID'])
        assert n['Properties']['id']==n['ID'] and n['ID'] not in ids
        assert re.fullmatch(r'\d{14}',n['Properties']['updated'])
        ids.add(n['ID'])
    else:assert 'ID' not in n
    if n['Type']=='NodeList':assert all(c['Type']=='NodeListItem' for c in n['Children'])
    if n['Type']=='NodeTable':assert all(c['Type'] in {'NodeTableHead','NodeTableRow'} for c in n['Children'])
    if n['Type']=='NodeTableHead':assert all(c['Type']=='NodeTableRow' for c in n['Children'])
    if n['Type']=='NodeTableRow':assert all(c['Type']=='NodeTableCell' for c in n['Children'])
    if n['Type']=='NodeHeading':assert 1<=n['HeadingLevel']<=6
    if n['Type']=='NodeLinkDest':
        destinations.append(n['Data']);assert (OUT/n['Data']).exists()
    for c in n.get('Children',[]):check(c,n)
check(doc)
assert len(destinations)==3
assert sy.stem==doc['ID'] and doc['Type']=='NodeDocument' and doc['Spec']=='2'
assert counts['NodeTable']>=15 and counts['NodeImage']==3
assert all(s in json.dumps(doc,ensure_ascii=False) for s in ['HZERO','循环提醒','AC20','Q12','服务工程师'])

archive=OUT/'SanVIST账户开通与设备绑定审批PRD.sy.zip'
root='SanVIST账户开通与设备绑定审批PRD'
with zipfile.ZipFile(archive,'w',zipfile.ZIP_DEFLATED) as z:
    z.write(sy,root+'/'+sy.name)
    for dest in images:z.write(OUT/dest,root+'/'+dest)
with zipfile.ZipFile(archive) as z:
    assert z.testzip() is None
    assert {name.split('/')[0] for name in z.namelist()}=={root}
    parsed=json.loads(z.read(root+'/'+sy.name));assert parsed==doc

readme='''# 导入说明

主交付：SanVIST账户开通与设备绑定审批PRD.sy.zip。
在思源笔记中选中目标笔记本或父文档，通过导入菜单选择 .sy.zip 导入该压缩包。包内为原生 SY 文档及三张泳道图，正文、标题、表格、列表可编辑。

本目录同时提供 Markdown 正文与 assets 图片供预览或其他格式导入。不要只复制单个 .sy 文件而遗漏 assets。

文档已检查 JSON 结构、块 ID 唯一性、表格与列表层级、图片引用及压缩包完整性；未在思源客户端执行实际导入验证。

评审时重点确认第 13 节：提醒参数、升级后的审批权、IMP 批量单型、D365 触发边界及原有临时访问规则。

格式依据：https://github.com/siyuan-note/siyuan/blob/master/docs/SY-FORMAT.md
导入包结构依据：https://github.com/siyuan-note/siyuan/blob/master/kernel/model/import.go
'''
(OUT/'导入说明.txt').write_text(readme)
report={'native_file':sy.name,'archive':archive.name,'block_count':len(ids),'headings':counts['NodeHeading'],'tables':counts['NodeTable'],'images':len(destinations),'acceptance_cases':20,'pending_decisions':12,'archive_bytes':archive.stat().st_size,'checks':'JSON、ID、原生层级、图片引用、ZIP完整性均通过；未执行思源客户端导入'}
(OUT/'validation.json').write_text(json.dumps(report,ensure_ascii=False,indent=2))
print(json.dumps(report,ensure_ascii=False))
