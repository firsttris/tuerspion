// Housing for the electronics of a Tapo D230, printed parts only. The original lid with the battery is let in from the back.
// x: left is negative seen from the front. y: down from the top edge of the ORIGINAL shell. z: 0 is the front, positive to the back.
// Part names are German: gehaeuse housing, feld front plate, schrift lettering, knopf button, glocke bell symbol,
// schalter button unit (base), stifte pins, licht light plate. druck = print orientation.
use <button.scad>
$fn = 64;
teil = "gehaeuse";   // which part; kollision* must come out empty
lage = "einbau";   // in place | print orientation
W = 95; H = 152; R = 6; oy = -3;   // housing starts 3 mm above the original shell
rand_pfosten = 13.3;   // board posts to top of the lip; lid and board plugged together measure 17.2 from lid back to board
steg = 1;   // lip that presses into the seal of the lid; the seal sits 1 mm below the edge, the white rim outside is 2 mm wide
pfosten_z = 14.8;   // top of the main board posts, sets how far the lens comes forward
linse_h = 14.8;   // main board to front of the lens
sitz = pfosten_z + rand_pfosten; ablage = sitz - 2.2;   // sitz: top of lip and lid bosses; ablage: floor beside the lip, with clearance
T = sitz - steg + 4.9 - .2;   // the lid ends up flush or slightly proud, never recessed
front = 3.2; feld_t = 1.6;
kam = 23.2; licht = 86; ir = licht-10.4; sens = licht-23.3;
licht_z = 4.6; pin_y = licht-8; pinx = 19.05; feld_y = 48; feld_h = 92;
A = [-17.6,9.7]; B = [20.5,48.3];
dome = [[21.75,5.3],[23.2,55.4],[21.75,140.4]];
name = "Muster"; name_y = 101; name_g = 10; name_t = 1.2;   // single letters set flush into the front, printed in a second colour
 ky = 126.5;
// The tested button unit (button.scad) sits in a pocket of the front and stands 1.4 proud
vor = 1.4; hub = 1.6; tasche = 7.4-vor;
ls_y = 140.75; ls_z = 16;   // speaker stands upright at the bottom and faces down, as in the original
 eps = .01;

module p(x,y,z=0) { translate([-x,-y,z]) children(); }
module rr(w,h,r) { offset(r) offset(delta=-r) square([w,h],center=true); }
module platte(w,h,r,t,f=.6) hull() { linear_extrude(eps) offset(delta=-f) rr(w,h,r); translate([0,0,f]) linear_extrude(t-f) rr(w,h,r); }

module gehaeuse() {
  difference() {
    union() {
      difference() {
        p(0,oy+H/2) platte(W,H,R,T,1.2);
        p(0,73,front) linear_extrude(T) rr(48.5,140.1,5);   // inside
        p(0,73,sitz) linear_extrude(T) rr(55.6,146.8,8.2);   // original lid, let in from the back
        p(0,73,ablage) linear_extrude(T) difference() { rr(55.6,146.8,8.2); rr(50.5,142.3,6); }   // deeper outside, so the lip remains
      }
      p(0,ky,1) linear_extrude(tasche+1.2-1) square([50,40.5],center=true);   // floor behind the button unit
      intersection() {
        p(0,73) linear_extrude(sitz) rr(49,140.6,5);
        union() {
          for (i=[0,2], s=[-1,1]) p(s*dome[i][0],dome[i][1],1) cylinder(d=5.2,h=sitz-1);
          for (s=[-1,1]) p(s*dome[1][0],dome[1][1],8) { cylinder(d1=1,d2=5.2,h=3); translate([0,0,3]) cylinder(d=5.2,h=sitz-11); }
          for (q=[A,B]) p(q[0],q[1],1.6) { cylinder(d=4.4,h=pfosten_z-1.6); cylinder(d1=7.5,d2=4.4,h=7); }
          p(0,(58.6+80.6)/2,1.6) linear_extrude(licht_z-1.6) square([48.5,22],center=true);   // flat support for the light board; two small posts let it wobble
          p(0,7.5,1.6) cylinder(d=10.8,h=5.8);
          for (s=[-1,1]) p(s*13.4,143.2,1) translate([-.8,0,0]) cube([1.6,4.6,21]);   // speaker guides
        }
      }
    }
    p(0,feld_y) translate([0,0,-1]) linear_extrude(1+feld_t) rr(83.4,feld_h+.4,4);   // dark front plate
    p(0,name_y,-1) linear_extrude(1+name_t+.1) name2d(.15);   // letters
    p(0,name_y,-1) linear_extrude(1.25) name2d(.28);   // wider at the front: the first layer is squeezed out
    p(0,ky,-1) linear_extrude(1+tasche+.05) rr(72.4,38.4,6.2);   // pocket for the button unit
    p(0,ky,0) linear_extrude(12) rr(12,14,2);   // plug and cable
    for (s=[-1,1], t=[-1,1]) p(s*27,ky+t*9,0) cylinder(d=10.6,h=11.6);   // room for the pin heads
    p(0,kam,0) cylinder(d=14.4,h=9);
    p(0,7.5,2.4) cylinder(d=7.8,h=9); p(0,7.5,6.6) cylinder(d1=7.8,d2=8.8,h=.9);    p(0,7.5,0) cylinder(d=2,h=9);
    p(0,licht,0) linear_extrude(5) rr(46.8,10.9,2.6);
    p(0,(59.4+91.45)/2,0) linear_extrude(feld_t+1.5) rr(46.8,91.45-59.4,2.6);   // pocket for the light plate
    for (s=[-1,1]) p(s*13,ir,0) cylinder(d=7,h=5);
    p(0,sens,0) cylinder(d=5.4,h=5);
    for (i=[-3:3]) p(i*3.2,150,10.6) translate([-.8,0,0]) cube([1.6,8,11]);
    for (d=dome, s=[-1,1]) p(s*d[0],d[1],sitz-11) cylinder(d=1.8,h=12);
    for (q=[A,B]) p(q[0],q[1],pfosten_z-9) cylinder(d=1.8,h=10);
  }
  // Pins through the two holes of the light board, then hot glue
  for (s=[-1,1]) p(s*pinx,pin_y,licht_z-.5) { cylinder(d=2.8,h=2.6); translate([0,0,2.6]) cylinder(d1=2.8,d2=2,h=.4); }
}
module feld() difference() {
  p(0,feld_y) platte(83,feld_h,3.8,feld_t,.4);
  p(0,kam,-eps) cylinder(d1=19,d2=14.4,h=feld_t+.1);
  p(0,7.5,-1) cylinder(d=2,h=5);
  p(0,licht,-1) linear_extrude(5) rr(44.8,8.9,2);
  for (s=[-1,1]) p(s*13,ir,-1) cylinder(d=5.2,h=5);   // infrared: clear windows, ordinary filament blocks it
  p(0,sens,-1) cylinder(d=3.6,h=5);
}
// One transparent plate for light, infrared and light sensor, held by the dark front plate
module lichtteile() difference() {
  union() {
    p(0,(59.6+91.25)/2,feld_t) linear_extrude(1.4) rr(46.4,91.25-59.6,2.5);
    p(0,licht) linear_extrude(feld_t+.1) rr(44.5,8.6,1.9);
    for (s=[-1,1]) p(s*13,ir) cylinder(d=5,h=feld_t+.1);
    p(0,sens) cylinder(d=3.4,h=feld_t+.1);
  }
  p(0,68.3,0) linear_extrude(9) square([38,1.2],center=true);   // slot: less of its own light reaches the light sensor
}
module name2d(d=0) offset(delta=d) mirror([1,0]) translate([.75,0]) text(name,size=name_g,font="Liberation Sans:style=Bold",halign="center",valign="center",spacing=1.16);
module schrift() p(0,name_y) linear_extrude(name_t) name2d();
module glocke2d(d=0) offset(delta=d) mirror([1,0]) scale(1.25) {
  difference() { offset(.8) g(); offset(-.8) g(); }
  translate([0,-7]) intersection() { difference() { circle(2.6); circle(1.1); } translate([-4,-4]) square([8,3.6]); }
}
module g() { hull() { translate([0,3]) circle(4.6); translate([-4.6,-1]) square([9.2,1]); } polygon([[-4.6,0],[4.6,0],[5,-2.6],[6.8,-4.6],[-6.8,-4.6],[-5,-2.6]]); }
module schalter() translate([0,-ky,-vor]) s_unterteil();
module knopf() difference() { translate([0,-ky,-vor]) s_knopf(); p(0,ky,-vor-3.5) linear_extrude(1.8) glocke2d(.12); }
module stifte() translate([0,-ky,-vor]) s_stifte();
module glocke() p(0,ky,-vor-2.5) linear_extrude(.8) glocke2d();

module deckel() { p(0,73,sitz+.02) linear_extrude(4.9-steg) rr(54.8,145.6,7.8); p(0,73,sitz-steg) linear_extrude(steg+.1) difference() { rr(54.8,145.6,7.8); rr(50.8,142.6,6.1); } p(0,99,sitz-steg-18.9) linear_extrude(18.95+steg) rr(44,75,4); }
module objektiv() p(0,kam,pfosten_z-linse_h) cylinder(d=12.9,h=linse_h);
module technik() {
  p(0,ky,6-vor) translate([-3,-3,0]) cube([6,6,3]);   // plug of the switch board
  translate([0,0,pfosten_z+.02]) linear_extrude(1.2) { p(0,31.5) square([45.4,38],center=true); p(0,33) square([36,52.4],center=true); }
  p(0,kam,pfosten_z-linse_h) cylinder(d=12.9,h=linse_h);
  p(-.7,54.3,pfosten_z-10) cylinder(d=9.5,h=10);
  p(0,licht-10.45,licht_z+.02) linear_extrude(1) difference() { square([43.4,29.9],center=true); for(s=[-1,1]) translate([s*19.05,2.45*-1]) circle(d=3.2); }
  p(0,licht,3.8) linear_extrude(.8) square([37,3.6],center=true);
  p(0,99,sitz-steg-18.9) linear_extrude(18.9+steg) rr(44,75,4);
  p(0,ls_y,ls_z) rotate([90,0,0]) linear_extrude(4.4,center=true) rr(24,15.2,7.5);
  p(0,73,sitz+.02) linear_extrude(4.9-steg) rr(54.8,145.6,7.8); p(0,73,sitz-steg) linear_extrude(steg+.1) difference() { rr(54.8,145.6,7.8); rr(50.8,142.6,6.1); }
}
module alles() { gehaeuse(); feld(); lichtteile(); schrift(); schalter(); knopf(); stifte(); translate([0,0,hub]) { knopf(); stifte(); } }
module zeig() {
  if (teil=="gehaeuse") gehaeuse(); if (teil=="feld") feld(); if (teil=="licht") lichtteile();
  if (teil=="schrift") schrift(); if (teil=="knopf") knopf(); if (teil=="stifte") stifte(); if (teil=="schalter") schalter(); if (teil=="glocke") glocke();
  if (teil=="technik") technik(); if (teil=="deckel") deckel(); if (teil=="objektiv") objektiv();
  if (teil=="platinen") difference() { technik(); scale([1,1,1]) { translate([0,0,-.01]) p(0,kam) cylinder(d=13.1,h=pfosten_z+.02); p(0,73,sitz-steg-.1) linear_extrude(9) square(200,center=true); p(0,99,sitz-steg-19) linear_extrude(30) rr(44.2,75.2,4); } }
  if (teil=="kollision") intersection() { alles(); technik(); }
  if (teil=="kollision2") intersection() { gehaeuse(); union() { feld(); lichtteile(); schrift(); knopf(); } }
  if (teil=="kollision4") intersection() { schalter(); union() { gehaeuse(); for (h=[0,hub]) translate([0,0,h]) { knopf(); stifte(); } } }
  if (teil=="kollision3") intersection() { gehaeuse(); for (h=[0,hub]) translate([0,0,h]) { knopf(); stifte(); } }
}
if (lage=="einbau") zeig();
else if (teil=="knopf"||teil=="glocke") translate([0,0,vor+2.5]) zeig();
else if (teil=="schalter") rotate([180,0,0]) translate([0,0,-tasche]) zeig();
else if (teil=="stifte") for (i=[0:4]) translate([i*13,0,1.7]) rotate([90,0,0]) s_stift();
else zeig();
