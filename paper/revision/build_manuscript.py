"""Build tables, vector figures and the editable manuscript from measured results."""
from pathlib import Path
import json
import re
import subprocess
from reportlab.pdfgen import canvas
from reportlab.lib.colors import HexColor
from docx import Document
from docx.shared import Inches, Pt, RGBColor
from docx.oxml import OxmlElement
from docx.oxml.ns import qn

ROOT = Path(__file__).resolve().parent
DATA = json.loads((ROOT/'results/summary.json').read_text())
FIG = ROOT/'figures'
FIG.mkdir(exist_ok=True)
POPPLER = Path.home()/'.cache/codex-runtimes/codex-primary-runtime/dependencies/native/poppler/Library/bin/pdftoppm.exe'

def get(layout,n,mechanism,scale,releases=1):
    return next(r for r in DATA if (r['layout'],r['venues'],r['mechanism'],r['scale_m'],r['releases']) == (layout,n,mechanism,scale,releases))

def ci(r,metric='attack_success'):
    return f"{r[metric]*100:.2f} ({r[metric+'_lo']*100:.2f}-{r[metric+'_hi']*100:.2f})"

def mdtable(headers,rows):
    return '\n'.join(['| '+' | '.join(headers)+' |','| '+' | '.join(['---']*len(headers))+' |']+['| '+' | '.join(map(str,row))+' |' for row in rows])

grid=[]; repeats=[]; utilities=[]
for layout in ['uniform','clustered']:
    for n in [25,100,400]:
        g=get(layout,n,'grid',1000)
        a=get(layout,n,'fresh_laplace',250)
        b=get(layout,n,'fresh_laplace',250,10)
        grid.append([layout.title(),n,ci(g),f"{g['displacement_m']:.1f}",f"{g['top5_overlap']*100:.2f}",f"{g['selection_regret_m']:.1f}"])
        repeats.append([layout.title(),n,ci(a),ci(b),ci(a)])
for mech,scales in [('grid',[250,500,1000]),('fresh_laplace',[100,250,500])]:
    for scale in scales:
        a=get('uniform',100,mech,scale)
        utilities.append(['Grid' if mech=='grid' else 'Laplace',scale,ci(a),f"{a['displacement_m']:.1f}",f"{a['top5_overlap']*100:.2f}",f"{a['selection_regret_m']:.1f}"])

tables={
'TABLE_GRID': 'Table 1. Grid width 1000 m. Identification is percentage with 95% seed-bootstrap interval; overlap is percentage. Distances are metres.\n\n'+mdtable(['Layout','N','Identification % (95% CI)','Displacement m','Overlap %','Regret m'],grid),
'TABLE_REPEATS': 'Table 2. Laplace radius r = 250 m. Identification percentage with 95% seed-bootstrap intervals. Memoization at ten releases equals its paired one-release result.\n\n'+mdtable(['Layout','N','Fresh 1 release','Fresh 10 releases','Memoized 10'],repeats),
'TABLE_UTILITY': 'Table 3. Uniform layout, 100 venues, one release. Scale denotes grid width g or Laplace calibration radius r; these parameters have different meanings. Identification percentage includes 95% seed-bootstrap interval.\n\n'+mdtable(['Mechanism','Scale m','Identification % (95% CI)','Displacement m','Overlap %','Regret m'],utilities)
}

COLORS = ['#165A72','#A34C18','#595959']
def axes(c,x0,y0,w,h,xlabel,ylabel,xticks,yticks,xmax,ymax):
    c.setFont('Helvetica',9)
    for v in yticks:
        y=y0+h*v/ymax
        c.setStrokeColor(HexColor('#dddddd'));c.line(x0,y,x0+w,y)
        c.setFillColor(HexColor('#222222'));c.drawRightString(x0-7,y-3,str(v))
    for v in xticks:
        x=x0+w*v/xmax;c.drawCentredString(x,y0-15,str(v))
    c.setStrokeColor(HexColor('#222222'));c.line(x0,y0,x0+w,y0);c.line(x0,y0,x0,y0+h)
    c.setFont('Helvetica',10);c.drawCentredString(x0+w/2,y0-35,xlabel)
    c.saveState();c.translate(x0-37,y0+h/2);c.rotate(90);c.drawCentredString(0,0,ylabel);c.restoreState()

def plot_repeats():
    path=FIG/'repeated_disclosure.pdf';c=canvas.Canvas(str(path),pagesize=(480,285))
    x0,y0,w,h=55,50,290,190
    axes(c,x0,y0,w,h,'Linked coordinate releases','Identification success (%)',[1,5,10],[0,20,40,60,80,100],10,100)
    c.setFont('Helvetica-Bold',11);c.drawString(55,263,'100 candidate venues; Laplace calibration radius 250 m')
    legend_y=226
    for i,layout in enumerate(['uniform','clustered']):
        color=HexColor(COLORS[i])
        for memo in [False,True]:
            mech='memoized_laplace' if memo else 'fresh_laplace'
            c.setStrokeColor(color);c.setFillColor(color);c.setLineWidth(1.6);c.setDash([4,3] if memo else [])
            points=[]
            for k in [1,5,10]:
                r=get(layout,100,mech,250,k);x=x0+w*k/10;y=y0+h*r['attack_success'];points.append((x,y))
                lo=y0+h*r['attack_success_lo'];hi=y0+h*r['attack_success_hi']
                c.line(x,lo,x,hi);c.line(x-3,lo,x+3,lo);c.line(x-3,hi,x+3,hi)
                c.circle(x,y,2.7,fill=not memo)
            for p,q in zip(points,points[1:]):c.line(*p,*q)
            c.line(360,legend_y,378,legend_y);c.setFont('Helvetica',8)
            c.drawString(383,legend_y-3,layout.title());c.drawString(383,legend_y-14,'memoized' if memo else 'fresh')
            legend_y-=43
    c.setDash([]);c.save()

def plot_tradeoff():
    path=FIG/'privacy_discovery.pdf';c=canvas.Canvas(str(path),pagesize=(480,285))
    x0,y0,w,h=55,50,280,190
    axes(c,x0,y0,w,h,'Nearest-five overlap (%)','Identification success (%)',[0,20,40,60,80,100],[0,20,40,60,80,100],100,100)
    c.setFont('Helvetica-Bold',11);c.drawString(55,263,'Uniform layout; 100 candidate venues')
    series=[('grid',[250,500,1000],1,'Grid'),('fresh_laplace',[100,250,500],1,'Laplace 1 release'),('fresh_laplace',[100,250,500],10,'Laplace 10 releases')]
    for i,(mech,scales,k,label) in enumerate(series):
        color=HexColor(COLORS[i]);c.setStrokeColor(color);c.setFillColor(color);c.setLineWidth(1.4)
        points=[]
        for scale in scales:
            r=get('uniform',100,mech,scale,k);x=x0+w*r['top5_overlap'];y=y0+h*r['attack_success'];points.append((x,y))
            lo=y0+h*r['attack_success_lo'];hi=y0+h*r['attack_success_hi'];c.line(x,lo,x,hi)
            c.circle(x,y,3,fill=1);c.setFont('Helvetica',8);c.drawString(x+5,y+5,str(scale))
        for p,q in zip(points,points[1:]):c.line(*p,*q)
        c.line(350,225-i*24,365,225-i*24);c.setFont('Helvetica',8);c.drawString(370,222-i*24,label)
    c.setFillColor(HexColor('#222222'));c.setFont('Helvetica',8)
    for j,line in enumerate(['Labels: scale in metres','Grid: width g','Laplace: radius r','Utility: first release','Bars: 95% seed CI']):c.drawString(350,135-j*13,line)
    c.save()

plot_repeats();plot_tradeoff()
for name in ['repeated_disclosure','privacy_discovery']:
    subprocess.run([str(POPPLER),'-png','-r','300','-singlefile',str(FIG/f'{name}.pdf'),str(FIG/name)],check=True,capture_output=True)

source=(ROOT/'manuscript.md').read_text(encoding='utf-8')
for key,value in tables.items():source=source.replace('{{'+key+'}}',value)
source=source.replace('{{FIG_REPEATS}}','![Repeated disclosure experiment](figures/repeated_disclosure.png)\n\nFigure 1. Repeated-coordinate attack at r = 250 m. Bars show 95% seed-bootstrap intervals; memoized lines reuse the one-release coordinate likelihood.')
source=source.replace('{{FIG_TRADEOFF}}','![Privacy and discovery trade-off](figures/privacy_discovery.png)\n\nFigure 2. Identification versus first-release nearest-five overlap. Labels denote grid width or noise calibration radius in metres. Connecting sampled points is a visual aid, not an estimated continuous frontier.')
assert '{{' not in source
(ROOT/'Food4All_Research_Manuscript.md').write_text(source,encoding='utf-8')

doc=Document();sec=doc.sections[0]
sec.page_width=Inches(8.27);sec.page_height=Inches(11.69)
sec.top_margin=sec.bottom_margin=Inches(.75)
sec.left_margin=sec.right_margin=Inches(.8)
normal=doc.styles['Normal'];normal.font.name='Times New Roman';normal.font.size=Pt(11)
normal.paragraph_format.line_spacing=1.1;normal.paragraph_format.space_after=Pt(6)
for name,size in [('Title',19),('Heading 1',13),('Heading 2',11.5)]:
    style=doc.styles[name];style.font.name='Times New Roman';style.font.size=Pt(size);style.font.color.rgb=RGBColor(0,0,0)
    style.paragraph_format.space_before=Pt(12);style.paragraph_format.space_after=Pt(6)
    style.paragraph_format.keep_with_next=True
doc.styles['Title'].font.bold=True
foot=sec.footer.paragraphs[0];foot.alignment=2
r=foot.add_run('Food4All research draft  |  ');r.font.size=Pt(8)
field=OxmlElement('w:fldSimple');field.set(qn('w:instr'),'PAGE');foot._p.append(field)
doc.core_properties.title=source.splitlines()[0][2:]
doc.core_properties.author=''
doc.core_properties.subject='Controlled synthetic evaluation for author and supervisor review'

def rich(p,text):
    for idx,part in enumerate(re.split(r'\*\*(.*?)\*\*',text)):
        r=p.add_run(part);r.bold=(idx%2==1)

lines=source.splitlines();i=0
while i<len(lines):
    line=lines[i].strip();i+=1
    if not line:continue
    if line.startswith('# '):doc.add_paragraph(line[2:],'Title');continue
    if line.startswith('## '):doc.add_paragraph(line[3:],'Heading 1');continue
    if line.startswith('### '):doc.add_paragraph(line[4:],'Heading 2');continue
    if line.startswith('|'):
        raw=[line]
        while i<len(lines) and lines[i].startswith('|'):raw.append(lines[i]);i+=1
        parsed=[[v.strip() for v in r.strip('|').split('|')] for r in raw]
        parsed=[r for r in parsed if not all(re.fullmatch(r'[-: ]+',v) for v in r)]
        table=doc.add_table(rows=0,cols=len(parsed[0]));table.autofit=False
        widths=([.73,.58,1.55,1.12,.9,.99] if parsed[0][0]=='Mechanism' else [.73,.34,1.55,1.15,1.02,1.08]) if len(parsed[0])==6 else [.8,.35,1.59,1.59,1.59]
        for col,width in zip(table.columns,widths):col.width=Inches(width)
        for ri,row in enumerate(parsed):
            cells=table.add_row().cells
            for ci,(cell,value) in enumerate(zip(cells,row)):
                cell.width=Inches(widths[ci]);cell.vertical_alignment=1
                p=cell.paragraphs[0];p.paragraph_format.space_after=Pt(4);p.paragraph_format.space_before=Pt(4)
                run=p.add_run(value);run.font.size=Pt(9);run.bold=ri==0
                tcPr=cell._tc.get_or_add_tcPr();borders=OxmlElement('w:tcBorders')
                for edge in ['top','left','bottom','right']:
                    e=OxmlElement('w:'+edge);e.set(qn('w:val'),'single');e.set(qn('w:sz'),'4');e.set(qn('w:color'),'D9D9D9');borders.append(e)
                tcPr.append(borders)
                if ri==0:
                    shade=OxmlElement('w:shd');shade.set(qn('w:fill'),'E7EDF3');tcPr.append(shade)
            props=table.rows[-1]._tr.get_or_add_trPr()
            no_split=OxmlElement('w:cantSplit');props.append(no_split)
            if ri==0:props.append(OxmlElement('w:tblHeader'))
        doc.add_paragraph().paragraph_format.space_after=Pt(1)
        continue
    if line.startswith('!['):
        img=re.search(r'\]\((.*?)\)',line).group(1)
        p=doc.add_paragraph();p.paragraph_format.keep_with_next=True
        p.add_run().add_picture(str(ROOT/img),width=Inches(6.45));continue
    p=doc.add_paragraph();rich(p,line)
    if re.match(r'^Table \d+\.',line):
        p.paragraph_format.keep_with_next=True
        for r in p.runs:r.font.size=Pt(9);r.italic=True
    if re.match(r'^Figure \d+\.',line):
        for r in p.runs:r.font.size=Pt(9);r.italic=True
try:
    doc.save(ROOT/'Food4All_Research_Manuscript.docx')
except PermissionError:
    (ROOT/'qa').mkdir(exist_ok=True)
    doc.save(ROOT/'qa/Manuscript_unverified.docx')
    print('Existing Word file locked; saved unverified editable copy under qa.')
print('Built editable manuscript, Markdown, data tables and two figures.')
