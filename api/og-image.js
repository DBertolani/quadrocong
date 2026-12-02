const zlib = require("zlib");

const WIDTH = 1200;
const HEIGHT = 630;
const COLORS = {
  background: [244, 247, 248], white: [255, 255, 255], border: [219, 228, 232],
  dark: [15, 61, 62], teal: [13, 148, 136], muted: [100, 116, 139]
};
const FONT = {
  A:"01110100011000111111100011000110001",B:"11110100011000111110100011000111110",C:"01111100001000010000100001000001111",D:"11110100011000110001100011000111110",E:"11111100001000011110100001000011111",F:"11111100001000011110100001000010000",G:"01111100001000010111100011000101111",H:"10001100011000111111100011000110001",I:"11111001000010000100001000010011111",J:"00111000100001000010100101001001100",K:"10001100101010011000101001001010001",L:"10000100001000010000100001000011111",M:"10001110111010110101100011000110001",N:"10001110011010110011100011000110001",O:"01110100011000110001100011000101110",P:"11110100011000111110100001000010000",Q:"01110100011000110001101011001001101",R:"11110100011000111110101001001010001",S:"01111100001000001110000010000111110",T:"11111001000010000100001000010000100",U:"10001100011000110001100011000101110",V:"10001100011000110001100010101000100",W:"10001100011000110101101011101110001",X:"10001100010101000100010101000110001",Y:"10001100010101000100001000010000100",Z:"11111000010001000100010001000011111",
  "0":"01110100011001110101110011000101110","1":"00100011000010000100001000010001110","2":"01110100010000100010001000100011111","3":"11110000010000101110000010000111110","4":"00010001100101010010111110001000010","5":"11111100001000011110000010000111110","6":"01110100001000011110100011000101110","7":"11111000010001000100010000100001000","8":"01110100011000101110100011000101110","9":"01110100011000101111000010000101110",
  "|":"00100001000010000100001000010000100",".":"00000000000000000000000000000000100","-":"00000000000000011111000000000000000",":":"00000001000010000000001000010000000"
};
function crc32(buffer){let crc=0xffffffff;for(let i=0;i<buffer.length;i++){crc^=buffer[i];for(let bit=0;bit<8;bit++)crc=(crc>>>1)^((crc&1)?0xedb88320:0);}return(crc^0xffffffff)>>>0;}
function pngChunk(type,data){const name=Buffer.from(type,"ascii"),length=Buffer.alloc(4);length.writeUInt32BE(data.length,0);const crc=Buffer.alloc(4);crc.writeUInt32BE(crc32(Buffer.concat([name,data])),0);return Buffer.concat([length,name,data,crc]);}
function createBanner(){
  const stride=WIDTH*3,pixels=Buffer.alloc((stride+1)*HEIGHT);
  for(let y=0;y<HEIGHT;y++){const row=y*(stride+1);pixels[row]=0;for(let x=0;x<WIDTH;x++){const p=row+1+x*3;pixels[p]=COLORS.background[0];pixels[p+1]=COLORS.background[1];pixels[p+2]=COLORS.background[2];}}
  function rect(x,y,w,h,color){const l=Math.max(0,x),t=Math.max(0,y),r=Math.min(WIDTH,x+w),b=Math.min(HEIGHT,y+h);for(let py=t;py<b;py++){let p=py*(stride+1)+1+l*3;for(let px=l;px<r;px++,p+=3){pixels[p]=color[0];pixels[p+1]=color[1];pixels[p+2]=color[2];}}}
  function line(x1,y1,x2,y2,thickness,color){const dx=Math.abs(x2-x1),sx=x1<x2?1:-1,dy=-Math.abs(y2-y1),sy=y1<y2?1:-1;let err=dx+dy,x=x1,y=y1;while(true){rect(x-Math.floor(thickness/2),y-Math.floor(thickness/2),thickness,thickness,color);if(x===x2&&y===y2)break;const e2=2*err;if(e2>=dy){err+=dy;x+=sx;}if(e2<=dx){err+=dx;y+=sy;}}}
  function text(value,x,y,scale,color){const chars=String(value).toUpperCase(),advance=6*scale,width=chars.length?chars.length*advance-scale:0;let cursor=x-Math.floor(width/2);for(const char of chars){const glyph=FONT[char]||"00000000000000000000000000000000000";for(let gy=0;gy<7;gy++)for(let gx=0;gx<5;gx++)if(glyph[gy*5+gx]==="1")rect(cursor+gx*scale,y+gy*scale,scale,scale,color);cursor+=advance;}}
  rect(90,65,1020,500,COLORS.border);rect(92,67,1016,496,COLORS.white);rect(92,67,1016,158,COLORS.dark);rect(92,225,1016,10,COLORS.teal);
  rect(178,111,92,76,COLORS.white);rect(186,126,76,53,COLORS.dark);rect(186,111,76,15,COLORS.white);rect(198,101,8,22,COLORS.white);rect(242,101,8,22,COLORS.white);line(198,151,215,166,7,COLORS.white);line(215,166,250,137,7,COLORS.white);
  text("QUADROCONG",690,132,8,COLORS.white);text("PROGRAMACAO SEMANAL DA CONGREGACAO",600,315,4,COLORS.dark);text("MWB  |  PREGACAO  |  FIM DE SEMANA  |  MECANICAS",600,405,3,COLORS.teal);text("cong.deab.com.br",600,505,3,COLORS.muted);
  const ihdr=Buffer.alloc(13);ihdr.writeUInt32BE(WIDTH,0);ihdr.writeUInt32BE(HEIGHT,4);ihdr[8]=8;ihdr[9]=2;
  return Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),pngChunk("IHDR",ihdr),pngChunk("IDAT",zlib.deflateSync(pixels,{level:9})),pngChunk("IEND",Buffer.alloc(0))]);
}
module.exports=function handler(req,res){const pngBuffer=createBanner();res.setHeader("Content-Type","image/png");res.setHeader("Cache-Control","public, max-age=86400");res.setHeader("Cross-Origin-Resource-Policy","cross-origin");return res.status(200).end(pngBuffer);};
