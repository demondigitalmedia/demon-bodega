/* The numbers the whole building is laid out from: frames, floor heights, themes. */

const F0 = 75, TOTAL = 412;
const MY = -21.5;   /* manhole sits out in the street, just behind the street-level resting spot */
const FZ={1:[0.15,5.15],2:[5.15,10.65],3:[10.65,14.25],4:[14.25,17.85],5:[17.85,21.45],6:[21.45,25.05],7:[25.05,28.65],8:[28.65,33.45]};
const RT=34.65;
const FLOOR_Z={8:31.05,7:26.85,6:23.25,5:19.65,4:16.05,3:12.45,2:7.9};
const FLOOR_NAME={8:'Penthouse',7:'Flightline DG'};
const THEMES={
  3:{acc:'#3fd1c1',wall:'#1f2c2e',flo:'#2b2621',root:110.0,cut:900,rate:.07},
  4:{acc:'#ff4d6d',wall:'#2e1b20',flo:'#2a211f',root:98.0,cut:700,rate:.11},
  5:{acc:'#ffb15c',wall:'#2f2519',flo:'#2c241c',root:130.8,cut:1100,rate:.05},
  6:{acc:'#a07cff',wall:'#231e34',flo:'#221f27',root:87.3,cut:600,rate:.09},
  7:{acc:'#7ddc6a',wall:'#1d2a1d',flo:'#25261f',root:146.8,cut:1300,rate:.06}
};
const FLOOR_TH={1:{acc:'#ff8a38',root:82.4,cut:850,rate:.12},2:{acc:'#f3e9da',root:196,cut:1800,rate:.03},3:THEMES[3],4:THEMES[4],5:THEMES[5],6:THEMES[6],
  7:{acc:'#2ef2c8',root:49,cut:420,rate:.05,beat:118},8:{acc:'#7dfcff',root:73.4,cut:650,rate:.05}};   /* set .bed to a file to give a floor its real music */
const RX_0=.4, RX_1=13.6, RY_0=.3, RY_1=10;   /* standard room footprint behind the facade */
const LINK_DEMO='https://example.com';         /* stand-in address until the real links are supplied */

export { MY, FZ, RT, FLOOR_Z, FLOOR_NAME, THEMES, RY_0, RY_1, FLOOR_TH, LINK_DEMO, F0, TOTAL };
