from PIL import Image, ImageDraw
import os, json, sys

OUT='/workspace/chats/ba6207a7d8bf45dd7cf490a7/PARADOX/public/assets/characters/heroes'
QA='/workspace/chats/ba6207a7d8bf45dd7cf490a7/PARADOX/qa/heroverify'

def key_image(path):
    im=Image.open(path).convert('RGB')
    W,H=im.size
    data=list(im.getdata())
    out=[None]*(W*H)
    for i,(r,g,b) in enumerate(data):
        s=min(r,b)-g
        if s>=90: a=0
        elif s<=45: a=255
        else: a=int(255*(90-s)/45)
        if s>0:
            cut=int(s*0.85)
            r=max(0,r-cut); b=max(0,b-cut)
        out[i]=(r,g,b,a)
    res=Image.new('RGBA',(W,H))
    res.putdata(out)
    return res

def row_bands(a, w, h):
    # a: RGBA image; find horizontal bands with solid alpha
    al=a.getchannel('A').point(lambda v: 255 if v>60 else 0)
    sw=w//2; sh=h//2
    small=al.resize((sw,sh), Image.BOX); px=small.load()
    rowhas=[any(px[x,y]>20 for x in range(sw)) for y in range(sh)]
    bands=[]; y=0
    while y<sh:
        if rowhas[y]:
            y0=y
            while y<sh and rowhas[y]: y+=1
            bands.append([y0*2, y*2])
        else: y+=1
    # merge bands separated by small gaps (<18px)
    merged=[]
    for b in bands:
        if merged and b[0]-merged[-1][1] < 18: merged[-1][1]=b[1]
        else: merged.append(b)
    bands=[b for b in merged if b[1]-b[0]>=30]
    return bands

def split_to_rows(a, w, h, bands, want):
    al=a.getchannel('A').point(lambda v: 255 if v>40 else 0)
    sw=w//4
    while len(bands)<want:
        # split the tallest band at the row with least coverage in its middle
        idx=max(range(len(bands)), key=lambda i: bands[i][1]-bands[i][0])
        y0,y1=bands[idx]
        lo=int(y0+(y1-y0)*0.3); hi=int(y0+(y1-y0)*0.7)
        small=al.crop((0,lo,w,hi)).resize((sw,hi-lo), Image.BOX)
        px=small.load()
        cov=[sum(1 for x in range(sw) if px[x,y]>20) for y in range(hi-lo)]
        best=min(range(len(cov)), key=lambda y: cov[y])
        cut=lo+best
        bands[idx:idx+1]=[[y0,cut],[cut,y1]]
    return bands

def clusters_from_cols(cols):
    runs=[]; i=0; n=len(cols)
    while i<n:
        if cols[i]:
            s=i
            while i<n and cols[i]: i+=1
            runs.append([s,i-1])
        else: i+=1
    return runs

def row_frames(a, W, band, N):
    y0,y1=band; h=y1-y0
    # tight x extent for the band
    crop=a.crop((0,y0,W,y1)).getchannel('A').point(lambda v: 255 if v>40 else 0)
    bbox=crop.getbbox()
    x0,x1=bbox[0],bbox[2]
    # legs band (bottom 60%..100%) gives clean figure feet/leg extents
    sw=W//2; bh=max(1,int(h*0.40)//2)
    bandc=a.crop((0,y0+int(h*0.60),W,y1)).getchannel('A').point(lambda v: 255 if v>40 else 0)
    small=bandc.resize((sw,bh), Image.BOX); px=small.load()
    cols=[any(px[x,y]>20 for y in range(bh)) for x in range(sw)]
    cols2=[]
    for c in cols: cols2.extend([c,c])
    cols2=cols2[:W]
    runs=clusters_from_cols(cols2)
    # merge tiny gaps
    merged=[]
    for r in runs:
        if merged and r[0]-merged[-1][1]<=8: merged[-1]=[merged[-1][0],r[1]]
        else: merged.append(r)
    runs=[r for r in merged if r[1]-r[0]>=max(14,int(W*0.012))]
    while len(runs)>N:
        gaps=[runs[i+1][0]-runs[i][1] for i in range(len(runs)-1)]
        k=min(range(len(gaps)), key=lambda i: gaps[i])
        runs[k:k+2]=[[runs[k][0], runs[k+1][1]]]
    centers=[int((s+e)/2) for s,e in runs]
    frames=[]
    for i,c in enumerate(centers):
        left = x0 if i==0 else (centers[i-1]+c)//2
        right = x1 if i==len(centers)-1 else (c+centers[i+1])//2
        left=max(0,left); right=min(W,right)
        frames.append([left,y0,right-left,h,c-left,h])
    return frames, centers

def a_x0_x1(a, band):
    W,H=a.size
    bb=a.crop((0,band[0],W,band[1])).getchannel('A').point(lambda v: 255 if v>40 else 0).getbbox()
    return bb[0],bb[2]

def process(name, counts, save_preview=True):
    src=f'/tmp/herogen/{name}-sheet.jpg'
    im=key_image(src)
    W,H=im.size
    im.save(f'{OUT}/{name}-sheet.png')
    bands=row_bands(im, W, H)
    if len(bands)!=len(counts): bands=split_to_rows(im, W, H, bands, len(counts))
    print(name, 'bands', bands, 'expected rows', len(counts))
    res={'rows':[], 'w':W, 'h':H}
    for i,(band,N) in enumerate(zip(bands,counts)):
        frames, centers = row_frames(im, W, band, N)
        if i in CENTERS.get(name, {}):
            cc=CENTERS[name][i]; crop=a_x0_x1(im, band)
            x0,x1=crop
            frames=[]
            for j,c in enumerate(cc):
                left = x0 if j==0 else (cc[j-1]+c)//2
                right = x1 if j==len(cc)-1 else (c+cc[j+1])//2
                left=max(0,min(int(left), W-2)); right=max(left+1,min(W,int(right)))
                frames.append([left, band[0], right-left, band[1]-band[0], max(0,min(right-left-1,c-left)), band[1]-band[0]])
            centers=cc
        if len(centers)!=len(frames): print('  WARN row',i,'centers',len(centers),'!=',len(frames))
        res['rows'].append(frames)
        print('  row',i,'band',band,'N',len(frames),'centers',centers,'heights',frames[0][3])
    json.dump(res, open(f'/tmp/herogen/{name}-frames.json','w'))
    # cut-frame montage for verification
    cell=130; cols=max(len(r) for r in res['rows']); rows=len(res['rows'])
    mont=Image.new('RGB',(cols*cell, rows*cell),(26,28,42)); dr=ImageDraw.Draw(mont)
    for ri,frames in enumerate(res['rows']):
        for fi,(sx,sy,sw,sh,ax,ay) in enumerate(frames):
            crop=im.crop((sx,sy,sx+sw,sy+sh))
            sc=min((cell-6)/crop.width,(cell-10)/crop.height,0.62)
            crop=crop.resize((max(1,int(crop.width*sc)),max(1,int(crop.height*sc))), Image.LANCZOS)
            cx=fi*cell+cell//2; base=ri*cell+cell-6
            mont.paste(crop,(cx-int(ax*sc), base-crop.height), crop)
            dr.text((fi*cell+3, ri*cell+3), f'{ri}.{fi}', fill=(255,220,140))
    mont.save(f'{QA}/{name}-cuts.jpg', quality=85)
    if save_preview:
        # preview: dark bg with frames cut on 2x? simple composite of whole keyed image
        bg=Image.new('RGBA',(W,H),(26,28,42,255)); bg.alpha_composite(im)
        bg.convert('RGB').save(f'{QA}/{name}-keyed.jpg', quality=85)
    if __name__=='__main__':
    cfg={'karim':[8,8,8], 'julian':[7,7], 'mera':[7,7,7], 'myrin':[8,8,8], 'milo':[9,8,8], 'tessa':[8,8,8], 'caroline':[10,10,10]}
    for n in sys.argv[1:] or list(cfg.keys()):
        process(n, cfg[n])
