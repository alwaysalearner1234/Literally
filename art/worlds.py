from studio import *
def market():
    box(0,4.6,1,25,.37,15,'61C7AD')
    for i in range(-9,10):box(i*1.24,4.38,1,1.232,.19,14,'58BBA2')
    for i in range(-9,10):
        x=i*1.25;c=cream if i%2 else 'FF584E'
        box(x,2.5,4.59,1.257,3.99,.26,c,.063,(.29,0,0))
        box(x,.64,3.94,1.258,.16,.57,c)
        ball(x,.64,3.72,.628,.09,.42,c)
    for x in [-7,7]:
        for y,z in [(2,-.15),(3.69,.92)]:
            box(x,y,z,7,1.65,.87,maple,.14)
            for j in range(3):
                xx=x-2.25+j*2.27
                col=(['FD5143','A1DF3C','FF9824'] if x<0 else ['F6A416','C4E03D','D74252'])[j]
                for k in range(6):
                    a=xx+(k%3-1)*.63+random.uniform(-.08,.08);h=z+.56+(k//3)*.44
                    yy=y+.48*(k//3)-.21
                    ball(a,yy,h,.38,.381,.397,col)
                    ball(a+.101,yy,h+.371,.22,.092,.113,'59AE39',(0,-.39,0))
                box(xx,y-.734,z+.031,2.241,.162,.184,'F5C880')
                box(xx,y-.85,z+.222,.69,.12,.49,cream)
                line([(xx-.21,y-.93,z+.25),(xx+.21,y-.93,z+.25)],'875048',.029)
        for i in (-1,1):box(x+i*3.42,2.92,.9,.21,2.72,4.84,maple)
    box(0,3.66,1.37,6.38,.24,5,'F1AB66',.11)
    box(0,3.46,1.37,6.05,.246,4.68,'468779',.112)
    star(2.29,3.29,1.94,.324,'FFE8A3')
    star(-2.04,3.29,1.46,.24,cream)
    star(-2.49,3.29,2.02,.124,cream)
    for x in (-9.62,9.62):box(x,1.28,1.68,.28,.42,6,maple)
def room():
    box(0,5.1,2,24,.242,10,'9CB3F1')
    box(0,4.56,2,7.44,.33,7.68,cream)
    box(0,4.32,2,7.04,.21,7.08,mat('9ED9FD',emit=.42))
    for x in (-2.33,1.6):
        for i in range(3):ball(x+i*.61,4.14,1.75+.21*sin(i*2.7),.73,.188,.44,mat('FFFFFF',emit=.25))
    box(0,3.9,3.16,7.44,.32,.162,cream)
    for i in (-1,1):
        for j in range(5):
            a=i*(3.11+.16*j)
            line([(a-i*.68,3.9,4.4),(a-.29*i,3.85,3.18),(a,3.82,1.1),(a-.28*i,3.82,-.45)],'7464CB' if j%2 else '9686EE',.176)
    box(0,2.88,-.42,23,4,.373,maple)
    box(0,2.93,-1.53,23,3.76,2.11,'FFDBAC')
    for x in (-9.56,-4.83):box(x,3,2.6,.244,2.662,6.65,maple)
    for k in [0,1]:
        h=2.32*k
        box(-7.2,3,h-.19,4.676,2.68,.211,maple)
        for i in range(8):
            col=[lemon,cream,pink,mint,blue,'FD7E35','967AD7'][random.randrange(7)]
            x=-9.18+i*.524
            ht=1.32+random.random()*.62
            box(x,2.933,h+ht/2,.501,1.436,ht,col,.057)
            for z in [.27,ht-.245]:box(x,2.211,h+z,.469,.05,.094,cream)
    # pinboard with a tiny solar system
    box(7.35,4.4,2.81,5.88,.343,3.88,maple,.13)
    box(7.35,4.24,2.81,5.64,.146,3.64,'BC7040')
    for j,x in enumerate([5.82,8.4]):
        box(x,4.069,2.81,2.183,.042,2.582,cream,.019,(0,.116-j*.244,0))
        ball(x,4.02,3.9,.102,.097,.104,pink)
        if not j:
            ball(x,3.989,2.89,.62,.064,.621,'E88439')
            ball(x,3.92,2.85,1,.063,.109,lemon,(0,-.283,0))
            star(x-.71,3.89,3.53,.171,blue)
        else:
            for k in range(5):box(x,3.997,2.18+k*.328,1.32,.05,.078,blue,.024)
    # classroom globe and pencil cup
    x=5.78
    cyl(x,2.42,-.098,.812,.244,blue,.11)
    cyl(x,2.42,.36,.102,.98,lemon)
    tor(x,2.42,1.16,1.075,.068,'EDBF60',front)
    ball(x,2.42,1.16,.948,.948,.948,'339DEE')
    for j in range(8):
        a=random.uniform(-1,1);q=random.uniform(-.87,.87)
        ball(x+sin(a)*cos(q)*.83,2.42-.81*cos(a)*cos(q),1.16+sin(q)*.867,.311,.24,.34,'94D753')
    cyl(8,2.1,.374,.521,1.22,pink)
    for j in range(6):
        a=j*.24-.58
        col=[mint,blue,lemon,purple,cream,pink][j]
        line([(8,2.1,.31),(8+sin(a)*1.52,2.1,1.87)],col,.081)
        ball(8+sin(a)*1.52,2.1,1.87,.085,.084,.168,maple)
def renderworld(n):
    clear();camera(20,16,(0,0,0))
    wooddesk=wood('FFCF91','E89D60') if n=='market' else wood('FFDDB1','ECAF79')
    for i in range(10):box(0,-1.85-i*2.48,-.24,24,2.483,.48,wooddesk,.04)
    if n=='market':market()
    else:room()
    light((-6,-2,7),(0,1,0),1420,6)
    light((4,-5,7),(0,2,0),960,8,(1,.94,.92))
    light((-6,-4,8),(0,1,0),1.12,8,(1,.89,.75),'SUN')
    scene.view_settings.exposure=.05
    save(n,1920,1080,9)
