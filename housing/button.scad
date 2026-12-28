// Button unit: base with the original switch board, silicone cap and two springs. Tested, do not change without a new test print.
$fn = 64; 
kw = 64; kh = 30; boden = 4.2; hinten = 7.4; ring = 3; fx = 27; bx = 27; by = 9; hub = 1.6;
module rr(w,h,r) { offset(r) offset(delta=-r) square([w,h],center=true); }
module zu(z,h) translate([0,0,z]) linear_extrude(h) children();
module s_unterteil() {
  difference() {
    union() {
      difference() { zu(0,hinten) rr(72,38,6); zu(-1,1+boden) rr(kw+.8,kh+.8,6.4); }
      zu(ring,2) rr(25.8,18.1,6.7);   // ring
      intersection() { for (s=[-1,1]) translate([s*fx,0,3.4]) cylinder(d=8,h=2); zu(3,3) rr(59.6,25,4); }   // spring cups
    }
    zu(ring-1,3) difference() { rr(23.4,15.7,5.5); rr(17.2,10.6,2.6); }   // groove for the silicone cap
    zu(ring-1,1.9) rr(20,13,3);
    zu(ring-1,4) rr(15.1,8.4,1.4);   // switch board
    zu(0,20) rr(7,8.4,.8); zu(ring+3-.01,20) rr(7,10.2,.8);   // plug, cable
    for (s=[-1,1]) { translate([s*fx,0,0]) cylinder(d=5.9,h=5.6); for (t=[-1,1]) translate([s*bx,t*by,0]) cylinder(d=7.5,h=20); }
  }
  for (s=[-1,1]) translate([-s*5.55,-s*2,4.4]) { cylinder(d1=1.1,d2=1.5,h=.4); translate([0,0,.4]) cylinder(d=1.5,h=1.7); }
}
module s_knopf() difference() {
  union() {
    difference() {
      hull() { zu(-2.5,.01) rr(kw-2,kh-2,5); zu(-1.5,4) rr(kw,kh,6); }
      zu(-.9,9) rr(kw-3.6,kh-3.6,4.4);
    }
    for (s=[-1,1]) { translate([s*fx,0,-1]) cylinder(d=8.4,h=1.6); for (t=[-1,1]) translate([s*bx,t*by,-1]) cylinder(d=7,h=hinten+1.1); }
    zu(-1,ring-.3+1) { square([5,1.6],center=true); square([1.6,5],center=true); }
  }
  for (s=[-1,1]) { translate([s*fx,0,-.9]) cylinder(d=5.9,h=9); for (t=[-1,1]) translate([s*bx,t*by,hinten+.1-6.3]) { cylinder(d=4.1,h=20); translate([0,0,5.7]) cylinder(d1=4.1,d2=5.1,h=.61); } }
}
// Pin: 4 mm thick, printed lying down so it does not snap; pushed into the hollow leg from behind, its head holds the button
module s_stift() intersection() {
  union() { cylinder(d1=3.2,d2=4,h=1); translate([0,0,1]) cylinder(d=4,h=5); translate([0,0,6]) cylinder(d=9,h=1.3); }
  translate([-20,-1.7,-1]) cube([40,40,40]);
}
module s_stifte() for (s=[-1,1], t=[-1,1]) translate([s*bx,t*by,hinten+.1-6]) s_stift();
