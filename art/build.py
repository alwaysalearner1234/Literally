import sys,os
sys.path.insert(0,os.path.dirname(__file__))
from studio import *

def kitchen():
    camera(20,16,(0,0,0))
    # The island is made from broad, satin-finished maple boards.
    woods=[wood(h,d) for h,d in [('FFD79F','EFA458'),('FFD19B','EC9E58'),('FFD5A0','F3A75D')]]
    for i in range(10):
        box(0,-1.85-i*2.48,-.24,24,2.483,.48,woods[i%3],.035)
    teal='61BCAF'
    box(0,3.8,-2,23,3.4,2.9,teal)
    box(0,3.5,-.54,23,4,.35,'FFEDD2',.11)
    for x in range(-10,11,2):
        box(x,2.03,-1.2,1.97,.16,1.04,'65B9AC')
        cyl(x,1.87,-1.09,.13,.22,lemon,.047,front)
    for i in range(-11,12):
        for k in range(8):
            if -4<=i<=3:continue
            box(i,5.46,k+.02,.992,.22,.994,random.choice(['FEEBD6','FFF3DE','F7E9DC','FFF0D6']),.036)
    box(-.5,5.46,-.28,8.3,.28,.52,cream)
    for x in (-4.5,3.5,-.5):
        box(x,5.1,3,.25,.39,7,cream)
    box(-.5,5.08,2.98,8.1,.37,.18,cream)
    box(-.5,4.96,-.03,8.64,1,.23,'FFE9C4')
    box(-.5,11,1,14,.3,15,mat('83D8FC',emit=.82))
    for i in range(23):
        x=random.uniform(-6,5)
        ball(x,random.uniform(7,9),random.uniform(-2,-.44),1.32,.78,random.uniform(.94,1.68),mat(random.choice(['C7E779','A2D874','81BD82']),emit=.29))
    for x in (-3,2.3):
        for i in range(3):
            ball(x+i*.6,9,1.18,.75,.38,.51-i*.13,mat('FFF9EE',emit=.5))
    for side in (-1,1):
        x=side*4-.50
        for i in range(7):
            a=x-side*i*.2
            line([(a,4.78,5),(a+side*.32,4.7,2.46),(x+side*.06-i*side*.057,4.68,1.39),(a+side*.44,4.7,.35)],'FFAF4F' if i%2 else 'FFD36A',.19)
        box(x-.1*side,4.42,1.4,.64,.35,.24,cream,.11)
    for x in (-8.28,-5.85,5.2,7.6,10):
        box(x,4.55,4.12,2.34,1.66,3.68,teal,.12)
        box(x,3.66,4.1,2.28,.17,3.49,'87D5C3',.08)
        box(x,3.55,4.1,1.94,.12,3.13,'78CCB9',.075)
        ball(x+.69 if x<0 else x-.69,3.36,2.8,.126,.13,.126,lemon)
    # toaster
    x=-7.3
    box(x,3,.34,2.78,1.58,1.43,'F76048',.44)
    box(x,3,.04,2.8,1.64,.26,'FF8762',.1)
    box(x,3,1.02,2.36,1.02,.19,cream,.09)
    for y in (2.77,3.23):
        box(x,y,1.12,1.91,.29,.05,ink,.022)
        box(x,y,1.27,1.63,.19,.6,'BD6327',.084)
        box(x,y-.04,1.29,1.53,.183,.51,'FFCA72',.08)
    for i in (-1,1):
        ball(x+i*.96,2.6,-.27,.18,.21,.2,ink)
    cyl(x+.85,2.15,.51,.23,.22,cream,.05,front)
    for i in range(3):box(x-.84+i*.24,2.21,.51,.103,.12,.38,'AF3632',.047)
    def plant(x,y,z,s,c):
        cyl(x,y,z+.43*s,.43*s,.86*s,c,.08*s,r2=.59*s)
        tor(x,y,z+.77*s,.56*s,.067*s,c)
        cyl(x,y,z+.86*s,.5*s,.05,'79443D')
        for i in range(15):
            a=2*pi*i/15;t=(i%3)*.44+.23
            ball(x+s*.53*cos(a),y+s*.53*sin(a),z+s*(1.35+.4*cos(t)),.24*s,.25*s,.78*s,random.choice(['39A96A','77C746','329359','9ADA5F']),(0,t,a))
    plant(-9.59,3,-.35,1.23,'FFA234')
    plant(2.53,4.5,.08,.77,'EF7662')
    plant(-3.07,4.6,.09,.69,'80D8CD')
    for idx,x in enumerate((-5.17,-4.23,8.65,9.7)):
        h=[1.39,.98,1.19,1.52][idx]
        cyl(x,3,h/2-.35,.443,h,cream,.09)
        cyl(x,3,h-.32,.46,.16,maple,.06)
        ball(x,3,h-.19,.1,.1,.1,maple)
        tor(x,3,h*.38-.35,.445,.031,teal)
    for i in range(2):
        x=4.7+i*.52;y=4.4-i*.4
        box(x,y,.5,1.47,.3,1.76,maple,.14,(0,.12-i*.31,0))
        box(x+.18-i*.43,y,1.53,.46,.28,.79,maple,.13)
    # utensil pot
    cyl(7.35,3.45,.28,.54,1.28,'FFB229',.12)
    tor(7.35,3.45,.84,.515,.056,cream)
    for i in range(4):
        a=(i-1.5)*.34;x=7.35+sin(a)*1.76
        line([(7.35,3.38,.5),(x,3.38,2.22)],maple,.064)
        if i%2: box(x,3.4,2.22,.45,.14,.72,['',pink,'',teal][i],.068,(0,a,0))
        else: ball(x,3.37,2.22,.21,.105,.36,maple,(0,a,0))
    for i in range(3):
        cyl(5.74,2.51,-.11+.17*i,.36,.49,[teal,cream,pink][i],.08,r2=.66)
        tor(5.74,2.51,.124+.17*i,.628,.043,cream)
    # back-wall hanging hooks
    line([(5,4.9,2.01),(9.55,4.9,2.01)],'B4804E',.048)
    for i in range(5):
        x=5.83+i*.76
        tor(x,4.87,1.91,.109,.03,'AA7243',front)
        line([(x,4.87,1.91),(x,4.87,1.12)],maple,.045)
        ball(x,4.87,1.05,.146,.097,.25,'7B9095')
    light((-6,2,7),(0,-4,0),1250,6,(1,.87,.64))
    light((4,-5,7),(0,2,0),880,8,(1,.94,.92))
    light((-6,4,8),(0,-1,0),1.38,8,(1,.89,.75),'SUN')
    scene.view_settings.exposure=.02
    b.ops.wm.save_as_mainfile(filepath=str(root/'art/kitchen.blend'),compress=True)
    save('kitchen',2400,1350,18)
if __name__=='__main__':
    args=sys.argv[sys.argv.index('--')+1:]
    if 'kitchen' in args:kitchen()
    elif 'worlds' in args:
        from worlds import renderworld
        renderworld('market')
        renderworld('room')
    else:
        from cast import render
        render(args)
