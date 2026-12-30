import sys,os
sys.path.insert(0,os.path.dirname(__file__))
from apartment import *
def pip(ang=0,pose='idle',x=0,y=0,z=0,size=1,tilt=0):
    before=set(sc.objects)
    skin=textured('87AE86','5B835F',39,.499,.003)
    dark=textured('4C745A','34513A',14,.469,.004)
    iris=textured('835029','271C12',60,.142,.001)
    pearl=mat('080E10',.118,.17)
    pearl.node_tree.nodes.get('Principled BSDF').inputs['Coat Weight'].default_value=.67
    gleam=mat('FAFFF9',emit=.84)
    snout=mat('261B17',.49)
    tip=mat('F9BB52',.3,.05,1.5)
    knit=textured('F08337','AD3D18',155,.923,.008)
    for m in [skin,dark]:m.node_tree.nodes.get('Principled BSDF').inputs['Subsurface Weight'].default_value=.066
    def group(label,before,pos,angle):
        part=b.data.objects.new(label,None);sc.collection.objects.link(part)
        for v in list(sc.objects):
            if v not in before and v!=part and v.parent==None:v.parent=part;v.location-=Vector(pos)
        part.location=pos;part.rotation_euler=angle
        return part
    S(0,0,.57,.365,.292,.478,skin)
    tummy=textured('CBD4A7','96B892',26,.64,.002)
    S(0,-.176,.52,.228,.14,.277,tummy)
    for i in [-1,1]:
        step=0
        if pose in ('left','right'):step=(.114 if pose=='left' else -.114)*i
        leg=.07 if step<0 else 0
        if pose in ('sit','read'):step=-.245
        S(i*.192,step/2,.255+leg,.13,.129,.194,dark,(-.5*step,0,0))
        S(i*.2,-.092+step,.103+leg,.154,.192,.106,skin,(step,0,0))
        for j in range(3):S(i*.2+j*.064,-.231+step,.092+leg,.047,.064,.046,skin)
        ax,ay,az=i*.408,-.136-step,.442
        if pose=='reach':ay=-.52;az=.694;ax=.292*i
        if pose=='read':ay=-.532;az=.541;ax=.366*i
        if pose=='wave' and i==1:ax=.631;ay=-.253;az=1.118
        mid=(i*.408,-.063-step,(.717+az)/2)
        if pose=='read':mid=(.431*i,-.186,.55)
        if pose=='wave' and i==1:mid=(.602,-.16,.791)
        line([(.247*i,0,.771),mid,(ax,ay,az)],skin,.088)
        S(ax,ay,az,.094,.099,.109,skin)
        for j in range(3):S(ax+i*.048*(j-1),ay-.04,az+(.084 if pose=='wave' and i==1 else -.083),.032,.048,.058,skin)
    if pose=='read':
        # Open, sewn field journal resting in Pip's hands.
        for side in (-1,1):
            rot=(.96,0,side*.355)
            B(.174*side,-.604,.611,.382,.478,.043,walnut,.012,rot)
            for j in range(5):
                B(side*.168,-.568+j*.006,.63-j*.002,.35,.45,.009,sand,.003,(.96,0,side*(.377+.018*j)))
            for j in range(2):
                B(side*.168,-.643,.625-.074*j,.159-.034*j,.013,.008,mat('D99257'),.003,rot)
        S(0,-.673,.622,.019,.029,.204,walnut,(-.61,0,0))
    # double knitted collar
    for k in (0,1):
        a=tor(0,0,.852+.085*k,.314,.067,knit,(0,.131-.201*k,0));a.scale.y=.92
        for j in range(91):
            t=j*tau/91
            S(.376*cos(t),.345*sin(t),.85+.085*k-(.041-.064*k)*cos(t),.012,.012,.044,knit,(0,.17,t))
    for j in range(11):line([(.167+.008*j,-.316,.88),(.28+.008*j,-.301,.711),(.271+.008*j,-.307,.542)],knit,.009)
    S(.231,-.306,.837,.112,.071,.104,knit)
    hstart=set(sc.objects)
    head=S(0,0,1.29,.578,.439,.467,skin)
    for i in [-1,1]:
        # translucent antenna tips with matching bioluminescent markings
        line([(i*.179,0,1.611),(i*.246,.025,1.833),(i*.344,.028,1.975)],dark,.02)
        S(.348*i,.028,1.977,.052,.047,.059,tip)
        S(i*.532,.014,1.205,.184,.089,.092,dark,(0,-i*.441,0))
        S(i*.57,-.034,1.218,.12,.054,.052,skin,(0,-i*.441,0))
        xx=.242*i
        if pose in ('blink','sleep'):
            line([(xx-.127,-.402-.059*i,1.266),(xx,-.444,1.236),(xx+.127,-.403+.059*i,1.267)],snout,.011)
        else:
            # outer socket, glassy sclera, amber iris and corneal reflection
            S(xx,-.356,1.309,.175,.099,.194,dark,(0,0,.221*i))
            S(xx,-.377,1.307,.157,.124,.176,pearl,(0,0,.19*i))
            S(xx-.019*i,-.462,1.308,.124,.051,.135,iris,(0,0,.16*i))
            S(xx-.024*i,-.479,1.316,.113,.042,.12,pearl,(0,0,.154*i))
            S(xx-.056,-.516,1.373,.023,.008,.03,gleam)
            S(xx+.012,-.519,1.397,.008,.006,.009,gleam)
        for j in range(12):
            fx=.303+r(-.052,.096);fz=r(1.106,1.157)
            fy=-.439*sqrt(max(.005,1-(fx/.578)**2-((fz-1.29)/.467)**2))
            rr=r(.004,.011)
            S(fx*i,fy,fz,rr,.006,rr,mat('E49F51',emit=.23) if j<4 else dark)
        S(i*.04,-.424,1.21,.009,.007,.008,dark)
    if pose=='think':S(0,-.437,1.127,.032,.024,.047,snout)
    else:line([(-.083,-.413,1.136),(0,-.411,1.112),(.083,-.413,1.136)],snout,.007)
    group('Head',hstart,(0,0,1.268),(-.275 if pose=='read' else .057,tilt,.071))
    a=group('Pip',before,(0,0,0),(0,0,ang))
    a.scale=(size,)*3;a.location=(x,y,z)
def actor():
    for name,ang,pose in [('pip',-.207,'idle'),('blink',-.207,'blink'),('side',1.13,'idle'),('step-a',1.13,'left'),('step-b',1.13,'right'),('wave',-.127,'wave'),('think',-.321,'think'),('work',.57,'reach'),('sit',-.026,'sit'),('sleep',0,'sleep'),('read',.152,'read')]:
        if 'only' in sys.argv and name not in sys.argv[sys.argv.index('only')+1:]:continue
        clear();pip(ang,pose,tilt=-.06)
        camera(2.23,12,(0,0,1.015))
        light((-3,-4,5),(0,0,1.253),371,3.7,(1,.905,.792))
        light((2,2,3),(0,0,1),574,2,(1,.71,.39))
        light((2,-2,2),(0,0,.977),65,3,(.71,.82,1))
        if name=='pip':b.ops.wm.save_as_mainfile(filepath=str(root/'art/Pip-home.blend'),compress=True)
        render(name,472,472,13)
def cover():
    shell();living();study()
    # walnut table up front
    B(0,-1.94,.449,8.16,2.741,.19,oak,.036)
    B(0,-1.931,.552,7.984,2.74,.019,walnut,.006)
    for j in range(6):B(0,-3.101+j*.457,.569,8.1,.456,.018,oak,.004)
    pip(-.434,'idle',1.171,-1.816,.586,1,-.127)
    mug(.274,-2.277,.579,1.313,mat('376259',.218))
    # Open field journal and pencil
    for i in [-1,1]:
        B(1+i*.269,-2.545,.642,.543,.689,.055,walnut,.014,(0,-i*.096,-.196))
        for j in range(6):
            B(1+i*.248,-2.545-i*.047,.676+j*.006,.509,.656,.009,sand,.002,(0,-i*(.095+.018*j),-.196))
        for j in range(9):
            y=-2.79+.053*j
            B(1+i*.263+(y+2.545)*.173,y-i*.05,.723,r(.224,.416),.004,.002,'4C432E',0,(0,-i*.187,-.196))
    line([(.39,-2.932,.611),(.177,-2.521,.62)],'A16C2E',.018)
    book(2.374,-2.34,.585,.786,.978,.13,rust,-.148)
    book(2.436,-2.31,.73,.669,.944,.103,fern,.149)
    plant(2.97,-1.582,.582,1.56,mat('A6532F',.59))
    for j in range(2):
        book(-.96,-2.193,.583+j*.118,.754,.918,.112,walnut,.134*j)
    plant(-2.41,-2.64,.579,2.435,fern)
    # Extra warm bounce and a backlit rim
    light((2.03,-.725,2.999),(1.15,-1.8,1.7),232,1.1,(1,.648,.283))
    light((-.755,-3.951,2.951),(1,-1.8,1.55),81,2.1,(1,.862,.704))
    b.ops.object.camera_add(location=(.071,-7.63,2.356))
    cam=b.context.object;sc.camera=cam
    cam.rotation_euler=(Vector((.092,-1.84,1.49))-cam.location).to_track_quat('-Z','Y').to_euler()
    cam.data.lens=37
    cam.data.dof.use_dof=True;cam.data.dof.focus_distance=5.562
    cam.data.dof.aperture_fstop=.32;cam.data.dof.aperture_blades=8
    sc.render.film_transparent=False
    b.ops.wm.save_as_mainfile(filepath=str(root/'art/First-contact.blend'),compress=True)
    render('cover',2400,1500,32)
if __name__=='__main__':
    if 'cover' in sys.argv:cover()
    else:actor()
