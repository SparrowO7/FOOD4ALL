"""Standalone PDF renderer used when native Office/LibreOffice is unavailable."""
from pathlib import Path
import re
import html
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle, Image, KeepTogether
from reportlab.lib import colors
from reportlab.lib.styles import ParagraphStyle
from reportlab.lib.enums import TA_LEFT
from reportlab.lib.pagesizes import A4

ROOT=Path(__file__).resolve().parent
source=(ROOT/'Food4All_Research_Manuscript.md').read_text(encoding='utf-8')
style=ParagraphStyle('Body',fontName='Times-Roman',fontSize=10.5,leading=13.5,spaceAfter=6,alignment=TA_LEFT,allowWidows=0,allowOrphans=0)
styles={
'title':ParagraphStyle('Title',parent=style,fontName='Times-Bold',fontSize=19,leading=22,spaceAfter=12),
'h1':ParagraphStyle('H1',parent=style,fontName='Times-Bold',fontSize=13,leading=16,spaceBefore=12,spaceAfter=6,keepWithNext=True),
'h2':ParagraphStyle('H2',parent=style,fontName='Times-Bold',fontSize=11.5,leading=14,spaceBefore=9,spaceAfter=5,keepWithNext=True),
'caption':ParagraphStyle('Caption',parent=style,fontName='Times-Italic',fontSize=9,leading=11,spaceAfter=6),
'cell':ParagraphStyle('Cell',parent=style,fontSize=8.3,leading=10,spaceAfter=0),
'reference':ParagraphStyle('Reference',parent=style,fontSize=9,leading=11.5,spaceAfter=6,splitLongWords=True),
}
def markup(s):
    s=html.escape(s)
    s=re.sub(r'\*\*(.*?)\*\*',r'<b>\1</b>',s)
    s=re.sub(r'(https://[^\s]+)',r'<link href="\1" color="#174b68">\1</link>',s)
    return s

story=[];lines=source.splitlines();i=0
while i<len(lines):
    line=lines[i].strip();i+=1
    if not line:continue
    if line.startswith('# '):story.append(Paragraph(markup(line[2:]),styles['title']));continue
    if line.startswith('## '):story.append(Paragraph(markup(line[3:]),styles['h1']));continue
    if line.startswith('### '):story.append(Paragraph(markup(line[4:]),styles['h2']));continue
    if line.startswith('|'):
        raw=[line]
        while i<len(lines) and lines[i].startswith('|'):raw.append(lines[i]);i+=1
        cells=[[v.strip() for v in row.strip('|').split('|')] for row in raw]
        cells=[row for row in cells if not all(re.fullmatch(r'[-: ]+',v) for v in row)]
        data=[[Paragraph(('<b>'+markup(v)+'</b>') if ri==0 else markup(v),styles['cell']) for v in row] for ri,row in enumerate(cells)]
        widths=([65,45,120,85,65,71] if cells[0][0]=='Mechanism' else [53,25,125,86,77,85]) if len(cells[0])==6 else [60,25,122,122,122]
        table=Table(data,colWidths=widths,repeatRows=1,hAlign='LEFT')
        table.setStyle(TableStyle([('GRID',(0,0),(-1,-1),.4,colors.HexColor('#d9d9d9')),('BACKGROUND',(0,0),(-1,0),colors.HexColor('#e7edf3')),('VALIGN',(0,0),(-1,-1),'MIDDLE'),('LEFTPADDING',(0,0),(-1,-1),5),('RIGHTPADDING',(0,0),(-1,-1),5),('TOPPADDING',(0,0),(-1,-1),6),('BOTTOMPADDING',(0,0),(-1,-1),6)]))
        story.extend([table,Spacer(1,9)]);continue
    if line.startswith('!['):
        path=re.search(r'\]\((.*?)\)',line).group(1)
        story.append(Image(str(ROOT/path),width=451,height=451*285/480));continue
    sty=style
    if re.match(r'^Table \d+\.',line):
        sty=ParagraphStyle('TableCaption',parent=styles['caption'],keepWithNext=True)
    elif re.match(r'^Figure \d+\.',line):sty=styles['caption']
    elif re.match(r'^\[\d+\]',line):sty=styles['reference']
    p=Paragraph(markup(line),sty)
    if line.startswith('Figure ') and story and isinstance(story[-1],Image):
        story[-1]=KeepTogether([story[-1],p])
    else:story.append(p)

def footer(c,d):
    c.saveState();c.setFont('Times-Roman',8);c.setFillColor(colors.HexColor('#555555'))
    c.drawString(72,28,'Food4All research draft | 13 October 2026')
    c.drawRightString(A4[0]-72,28,str(d.page));c.restoreState()

pdf=SimpleDocTemplate(str(ROOT/'Food4All_Research_Manuscript.pdf'),pagesize=A4,
    leftMargin=72,rightMargin=72,topMargin=48,bottomMargin=48,
    title=source.splitlines()[0][2:],author='',allowSplitting=True)
pdf.build(story,onFirstPage=footer,onLaterPages=footer)
print('Built standalone PDF from the same expanded manuscript source.')
