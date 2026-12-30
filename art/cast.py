from studio import *
import mathutils
def pip(mood):
    skin=mat('83E356',.39)
    edge='55C65B'
    gold=mat('FFBA18',.26,0,.16)
    eye=mat('1F1535',.19)
    shine=mat('FFFEF1',emit=.83)
    fabric=mat('8751E3',.65)
    ball(0,0,1.04,.87,.69,.91,skin)
    for i in (-1,1):
        ball(i*.46,-.24,.259,.429,.53,.259,skin)
        # stalks
        line([(i*.615,0,3.12),(i*.733,0,3.56),(i*.95,0,3.84)],edge,.088)
        ball(i*.96,0,3.85,.2,.2,.208,skin)
        # ears
        ball(i*1.39,0,2.16,.438,.22,.25,edge,(0,-i*.42,0))
        ball(i*1.48,-.045,2.208,.295,.185,.15,skin,(0,-i*.42,0))
        # onesie straps and hands
        line([(i*.5,.1,1.58),(i*.535,-.385,1.55),(i*.426,-.665,1.04)],fabric,.117)
        lifted=(mood=='cheer' or (mood=='wave' and i==1))
        if mood=='think' and i==1:
            ax,az= .62,1.49
            line([(.68,0,1.18),(.94,-.65,.97),(ax,-.92,az)],skin,.175)
        else:
            ax,az=(1.47,1.65) if lifted else (1.02,.875)
            line([(i*.63,0,1.25),(i*1,-.24,1.12),(i*ax,-.54,az)],skin,.18)
        ay= -1 if mood=='think' and i==1 else -.57
        ball(i*ax,ay,az,.234,.21,.275,skin,(0,i*.31,0))
        ball(i*(ax-.173),ay-.067,az+.049,.12,.12,.155,skin)
    ball(0,-.152,.802,.873,.673,.609,fabric)
    box(0,-.682,1.066,1.05,.219,.704,fabric,.104)
    for i in (-1,1):
        cyl(i*.385,-.81,1.198,.08,.076,gold,.022,front)
    star(0,-.835,.829,.273,gold)
    head=ball(0,0,2.44,1.512,1.109,1.166,skin)
    for v in head.data.vertices:
        v.co.x*=1-.105*v.co.z
    for i in (-1,1):
        # candy freckles and blush
        ball(i*.949,-.896,2.16,.21,.052,.112,'FF9084',(0,0,i*.465))
        for k in range(2):
            ball(i*(.94+.078*k),-.959+.046*k,2.164+.019*k,.026,.026,.032,'FFCF8E')
        if mood in ('cheer','blink'):
            pts=[(i*.602+j*.125,-1.071+j*.048*i,2.49+(.119 if mood=='cheer' else -.026)*(1-j**2/4))for j in range(-2,3)]
            line(pts,eye,.052)
            for p in (pts[0],pts[-1]):ball(*p,.052,.052,.052,eye)
        else:
            x=i*.603
            ball(x,-.975,2.55,.332,.17,.409,eye,(0,0,i*.224))
            ball(x-.084,-1.135-.017*i,2.684,.084,.033,.092,shine)
            ball(x+.088,-1.124+.018*i,2.482,.039,.018,.044,shine)
            if mood=='think':
                line([(x-.155,-.774,3.063),(x,-.797,3.112),(x+.148,-.795,3.05-.104*i)],edge,.041)
        for j in range(2):
            ball(i*(.87+.125*j),-.77+.055*j,2.966-.045*j,.06-.013*j,.032,.05,'C9F682')
    if mood=='think':
        ball(0,-1.104,2.271,.102,.036,.125,eye)
    elif mood=='work':
        line([(-.17,-1.108,2.303),(0,-1.122,2.206),(.17,-1.108,2.303)],eye,.035)
    else:
        shape([(-.224,2.364),(-.122,2.341),(0,2.331),(.122,2.341),(.224,2.364),(.19,2.257),(.134,2.178),(.067,2.145),(0,2.141),(-.067,2.145),(-.134,2.178),(-.19,2.257)],-1.103,.062,eye,.022)
        ball(0,-1.138,2.202,.114,.017,.05,'FF676A')
    product(4.48,2.014,7,0)
    if mood=='smile':b.ops.wm.save_as_mainfile(filepath=str(root/'art/Pip.blend'),compress=True)
    save('pip-'+mood,680,samples=18)
def render(args):
    for mood in ['smile','blink','think','cheer','work','wave']:
        if 'pip' in args or mood in args:
            clear();pip(mood)
    if 'pip' not in args:products(args)
    if 'extras' in args:
        for n in ['slice','slices','rounds','berrypile','fruitbase']:
            clear()
            if n=='fruitbase':
                plate('dryveg',True)
                product(4.728,.225,25,-12)
            elif n.startswith('slice'):
                for i in range(2 if n=='slices' else 1):
                    box(i*.12,0,.16+i*.268,2.12,2.03,.297,'C6631F',.139)
                    box(i*.12,0,.283+i*.268,1.92,1.83,.108,'FFD18E',.053)
                    for j in range(21):
                        ball(i*.12+random.uniform(-.85,.85),random.uniform(-.81,.81),.34+i*.268,.035,.034,.011,'F8BC76')
                product(3.25,.31,33,17)
            else:
                for j in range(3):
                    if n=='rounds':cucumber(-.52+j*.52,.17*(-1)**j,.359+j*.064,1.233)
                    else:fruit(-.72+j*.702,.18*(-1)**j,.635,.74)
                product(3,.41,33,-18)
            save(n,400,samples=12)

def label(word,x,y,z,size,c):
    b.ops.object.text_add(location=(x,y,z),rotation=front)
    o=b.context.object;f=o.data
    f.body=word;f.align_x='CENTER';f.align_y='CENTER';f.size=size;f.extrude=.009;f.bevel_depth=.005
    if Path('C:/Windows/Fonts/arialbd.ttf').exists():f.font=b.data.fonts.load('C:/Windows/Fonts/arialbd.ttf')
    obj(o,c)
def loaf(opened=False):
    # Whipped cream faces, rounded split top and caramel crust.
    for i in range(6):
        y=i*.325-.82
        box(0,y,.86,1.75,.33,1.69,'B85E25',.153)
        for x in [-.38,.38]:ball(x,y,1.54,.561,.166,.456,'CF6D23')
        if i==0:
            box(0,y-.13,.86,1.54,.116,1.48,'FFCB76',.056)
            for x in [-.38,.38]:ball(x,y-.142,1.54,.462,.051,.329,'FFCB76')
    film=mat('BFE7FF',.25);p=film.node_tree.nodes.get('Principled BSDF');p.inputs['Alpha'].default_value=.134
    box(0,0,1.05,1.96,2.12,2.12,film,.35)
    for y in [-1.048,1.048]:
        box(0,y,.41,1.886,.083,.64,'F74635',.04)
        box(0,y,.74,1.803,.082,.071,cream,.028)
    for i in (-1,1):
        box(i*.94,0,.41,.08,2.021,.64,'F74635',.032)
        box(i*.94,0,.74,.079,1.993,.071,cream,.023)
        for j in range(5):
            for k in range(2):ball(i*.984,-.8+j*.385+k*.084,.28+k*.26,.02,.044,.044,cream)
    cyl(0,-1.103,1.035,.535,.064,cream,.022,front)
    tor(0,-1.142,1.035,.464,.024,'F74635',front)
    label('BREAD',0,-1.154,1.01,.303,'A53B1D')
    for j in [-1,0,1]:
        ball(.088*j,-1.167,1.248,.044,.017,.079,'DF842D',(0,j*.57,0))
    if not opened:
        for j in range(16):
            a=pi*j/8
            line([(.85*cos(a),.97*sin(a),1.81),(.452*cos(a),.46*sin(a),2.214),(.184*cos(a),.19*sin(a),2.48),(.32*cos(a),.29*sin(a),2.85+.051*cos(3*a))],film,.11)
        cyl(0,0,2.47,.32,.17,pink,.062)
        cyl(0,0,2.752,.22,.416,'FF5540',.047,r2=.489)
        for j in range(12):
            a=pi*j/6
            ball(.35*cos(a),.35*sin(a),2.794,.146,.143,.239,'FF5540')
    else:
        for i in (-1,1):
            line([(i*.927,-.85,1.43),(i*1.122,0,1.812),(i*.927,.85,1.43)],film,.19)
def cucumber(x,y,z,s):
    cyl(x,y,z,.495*s,.186*s,'29884A',.02)
    cyl(x,y,z+.084*s,.437*s,.045*s,'A6DD61',.016)
    cyl(x,y,z+.104*s,.366*s,.02*s,'D9F587',.008)
    for i in range(3):
        a=pi*2*i/3
        for j in [-.035,.035]:
            ball(x+.179*s*sin(a)+j*cos(a),y+.179*s*cos(a)-j*sin(a),z+.117*s,.024*s,.097*s,.013,cream,(0,0,-a))
def butter(opened):
    box(0,0,.541,2.3,1.62,1.08,'FFBF23',.239)
    box(0,0,.545,2.327,1.647,.624,'FFF6D6',.22)
    box(0,0,1.054,2.406,1.72,.159,mat('3386DA',.28) if not opened else cream,.076)
    if opened:
        box(0,0,1.125,2.167,1.521,.117,'FFD332',.054)
        for i in range(3):ball(-.51+.48*i,0,1.195,.341,.37,.07,'FFE377')
    else:
        ball(0,0,1.12,.705,.492,.035,cream)
        star(0,-.832,.562,.177,lemon)
    label('BUTTER',0,-.855,.549,.498,'175694')
def knife(loaded):
    box(-.664,0,.151,1.882,.424,.11,mat('C8D4DE',.32,.42),.053)
    ball(-1.546,0,.159,.207,.214,.053,mat('C8D4DE',.32,.42))
    box(.976,0,.155,1.859,.513,.302,purple,.142)
    for i in (0.458,1.513):cyl(i,0,.308,.062,.019,cream,.009)
    if loaded:box(-1.23,0,.289,.66,.413,.285,'FFCE26',.122)
def plate(stage,berries_only=False):
    cyl(0,0,.136,1.913,.19,cream,.087,r2=2.18)
    tor(0,0,.214,1.96,.17,cream)
    tor(0,0,.287,2.106,.063,'28BFB6')
    tor(0,0,.348,1.916,.024,'68CEC5')
    cyl(0,0,.192,1.86,.091,'FFFDFC',.038)
    if stage=='plate':return
    def bread(z,offset=0):
        box(offset,0,z,2.12,2.03,.297,'C6631F',.139)
        box(offset,0,z+.123,1.92,1.83,.108,'FFD18E',.053)
        for i in range(23):
            ball(offset+random.uniform(-.85,.85),random.uniform(-.81,.81),z+.18,.035,.034,.011,'F8BC76')
    bread(.382)
    if stage=='base':return
    buttered=stage not in ('dryveg','jam','toast')
    if buttered or stage in ('jam','toast'):
        for i in range(5):
            ball(-.686+i*.342,.025,.572,.329,.862+random.random()*.145,.052+random.random()*.043,'FFDA2A' if buttered else 'D82647')
    if stage in ('spread','jam'):return
    for i in (-1,1):
        for j in (-1,1):
            if stage=='toast' or berries_only:
                fruit(i*.437,j*.44,.841,.54)
            else:cucumber(i*.52,j*.513,.724,.996)
    if stage=='sandwich':bread(1.032,.04)
def fruit(x,y,z,s):
    ball(x,y,z,.57*s,.53*s,.581*s,'F33836')
    for i in range(5):ball(x+sin(i*1.257)*s*.178,y+cos(i*1.257)*s*.178,z+.541*s,.11*s,.261*s,.059*s,'50AC31',(0,0,-i*1.257))
    for i in range(10):ball(x+sin(i*1.94)*s*.546,y+cos(i*1.94)*s*.5,z+s*.15*cos(i*3),.027*s,.024*s,.049*s,lemon)
def products(args):
    def shot(n,w,z,e=23,a=-14,res=460):
        product(w,z,e,a)
        if n=='sandwich':b.ops.wm.save_as_mainfile(filepath=str(root/'art/Lunch.blend'),compress=True)
        save(n,res,samples=12)
    for n in ('bread','bread-open','butter','butter-open','knife','loaded','greens','board','plate','base','spread','dryveg','veg','sandwich','jam','toast','jar','jar-open','berries','jamknife','big','apple','bag','bag-open','pencil','bottle','book','shelf','basket'):
        if n not in args and 'all' not in args:continue
        clear()
        if n in ('bread','bread-open','big'):
            loaf(n=='bread-open');shot(n,3.72,1.374,17,26,540)
        elif n.startswith('butter'):butter(n.endswith('open'));shot(n,3.131,.55,22,-14)
        elif n in ('knife','loaded','jamknife'):
            knife(n=='loaded')
            if n=='jamknife':ball(-1.2,0,.257,.36,.234,.088,'B3153A')
            shot(n,4.15,.18,34,27)
        elif n in ('greens','board','berries'):
            box(0,0,.11,2.748,1.83,.22,maple,.107)
            box(1.55,0,.11,1.018,.601,.216,maple,.103)
            cyl(1.812,0,.223,.106,.012,'8F4B2D',.004)
            if n=='greens':
                for j in range(4):cucumber(-.772+j*.521,.17*(-1)**j,.359+j*.064,1.233)
            if n=='berries':
                for j in range(3):fruit(-.72+j*.702,.18*(-1)**j,.635,.74)
            shot(n,4.11,.345,30,-13)
        elif n in ('plate','base','spread','dryveg','veg','sandwich','jam','toast'):
            plate(n);shot(n,4.728,.225,25,0 if n=='plate' else -12,600)
        elif n in ('jar','jar-open'):
            cyl(0,0,.794,.704,1.56,'CE1640',.142)
            cyl(0,0,.781,.721,.699,cream,.044)
            label('JAM',0,-.739,.81,.41,'B82245')
            if n=='jar':cyl(0,0,1.573,.735,.25,pink,.065)
            else:tor(0,0,1.55,.581,.069,'F39388')
            shot(n,2.486,.779,21,3)
        else: school(n,shot)

def school(n,shot):
    if n=='bag' or n=='bag-open':
        sky='1898C8'; trim='105997'
        tor(0,.146,2.58,.347,.084,trim,front)
        for i in (-1,1):
            box(i*.81,.644,1.144,.376,.77,1.717,trim,.175)
            box(i*1.042,.01,.67,.36,.825,.939,sky,.15)
        box(0,0,1.332,2.246,1.38,2.55,sky,.481)
        if n=='bag-open':
            ball(0,-.223,2.56,.967,.611,.206,trim)
            ball(0,-.255,2.603,.907,.562,.207,ink)
        else:
            line([(-1.12,-.28,1.523),(-.891,-.28,2.432),(0,-.28,2.625),(.891,-.28,2.432),(1.12,-.28,1.523)],trim,.054)
            box(.898,-.364,2.3,.13,.139,.365,lemon)
        box(0,-.719,.772,1.778,.492,1.041,'FFC344',.224)
        box(0,-.951,.999,1.452,.042,.044,'CA4B23',.019)
        star(0,-.984,.623,.278,cream)
        shot(n,3.64,1.38,21,-12)
    elif n=='apple':
        for i in (-1,1):ball(i*.236,0,.829,.709,.834,.824,'ED2533')
        line([(0,0,1.37),(.021,0,1.725),(.173,0,2)],'673B23',.058)
        ball(-.23,0,1.826,.471,.123,.179,'6DCF24',(0,.33,0));shot(n,2.532,1,16,10)
    elif n=='book':
        box(0,0,.25,2.339,2.922,.36,cream)
        for z in (.057,.43):box(0,0,z,2.394,2.99,.085,pink,.04)
        box(-1.177,0,.245,.187,2.991,.47,'AB274C')
        box(0,.48,.488,1.68,1,.043,cream,.02)
        for i in (-1,0,1):box(0,.5+.264*i,.511,1.281,.059,.016,'AC8678',.006)
        shot(n,4,.223,36,-17)
    elif n=='bottle':
        cyl(0,0,1,.622,2,'38CAB6',.168)
        cyl(0,0,2.024,.54,.418,blue,.071)
        tor(0,0,2.233,.251,.072,blue,front)
        star(0,-.64,1.08,.35,cream)
        shot(n,3.16,1.19,18,4)
    elif n=='pencil':
        box(0,0,.367,2.795,1.007,.729,purple,.243)
        box(0,0,.481,2.823,1.033,.132,lemon)
        box(.936,-.565,.408,.164,.1,.332,lemon)
        for i in range(5):ball(i*.44-.89,.033,.732,.116,.115,.024,cream)
        shot(n,3.516,.37,28,16)
    elif n=='shelf':
        box(0,0,.138,3.796,2.57,.259,maple,.128)
        for i in (-1,1):box(0,i*1.241,.279,3.74,.152,.451,maple,.076)
        label('TOMORROW',0,-1.327,.282,.371,cream)
        shot(n,4.87,.214,28,0)
    elif n=='basket':
        box(0,0,.614,2.992,1.89,1.265,'FF6D39',.239)
        box(0,0,1.229,3.181,2.049,.226,lemon,.11)
        box(0,0,1.328,2.931,1.813,.03,'9D4217')
        for i in range(-4,5):box(i*.289,-.942,.621,.113,.06,.742,'C2411F',.03)
        for i in (-1,1):
            y=i*1.059
            line([(-1.24,y,1.109),(-.75,y,2.25),(0,y,2.289),(.75,y,2.25),(1.24,y,1.109)],'307B9A',.092)
        shot(n,4.012,1.126,19,-14)
