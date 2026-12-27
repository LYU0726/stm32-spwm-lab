/* STM32F103C8T6, HSE 8 MHz. Logic-level experiment only. */
typedef unsigned int u32;
typedef unsigned short u16;
#define REG(a) (*(volatile u32 *)(a))
#define RCC(i) REG(0x40021000u+(i))
#define PORT(p,i) REG(0x40010800u+1024u*(p)+(i))
#define U(i) REG(0x40004400u+(i))
#define TIM1(i) REG(0x40012c00u+(i))
#define TIM3(i) REG(0x40000400u+(i))
#define LED(v) (PORT(2,16)=1u<<((v)?29:13))
#include "lut.h"
extern u32 __begin, __end;
void reset(void);
void update(void);
void tick(void);
__attribute__((section(".vectors"))) void (*const vectors[42])(void)={
 [0]=(void*)0x20005000, [1]=reset,[15]=tick,[41]=update};
static volatile u32 ms,ix,active,shadow,recording,filled,waiting,serialno;
static u32 freq,amp,dead,step,arr,n;
typedef struct {u16 idx,a,b,c,edge[4],flags;} Frame;
static volatile Frame store[240];
static void put(char c){while(!(U(0)&128)){} U(4)=c;}
static void str(const char *p){while(*p)put(*p++);}
static void number(u32 x){if(x>=10)number(x/10);put('0'+x%10);}
static void col(u32 x){put(',');number(x);}
static void status(void){str("V1");col(freq);col(amp);col(dead);col(STAGE);str("\n");}
static void clock72(void){
 RCC(0)|=1u<<16;while(!(RCC(0)&(1u<<17))){}
 REG(0x40022000)=0x12;
 RCC(4)=(7<<18)|(1<<16)|(4<<8);
 RCC(0)|=1u<<24;while(!(RCC(0)&(1u<<25))){}
 RCC(4)|=2;while((RCC(4)&12)!=8){}
 RCC(24)=0x81d; RCC(28)=(1<<17)|(1<<1);
 PORT(2,4)=(PORT(2,4)&~(15<<20))|(2<<20);
 PORT(0,0)=(PORT(0,0)&~0xff00)|0x4b00; U(8)=313;U(12)=0x200c;
}
void tick(void){ms++;if(STAGE==4&&ms%BLINK==0)PORT(2,12)^=1<<13;}
static u32 value(u32 p){
 if(STAGE<9)return arr*(STAGE==5?50:DUTY)/100;
 int sample=sine[p%2400];
 return (arr*(100000+sample*(int)amp)+100000)/200000;
}
static void preload(u32 p){
 TIM1(52)=value(p);TIM1(56)=value(p+1600);TIM1(60)=value(p+800);
}
void update(void){
 TIM1(16)=0;
 if(recording){
  u32 i=filled,flags=TIM3(16);
  volatile Frame *r=&store[i];
  r->idx=active;
  /* TI1 direct rising / indirect falling. TI3 direct rising / indirect falling. */
  r->edge[0]=TIM3(64);r->edge[1]=TIM3(52);
  r->edge[2]=TIM3(56);r->edge[3]=TIM3(60);
  r->flags=(flags&0x1e00)|((~flags)&30);
  TIM3(16)=0;
  r->a=value(active);r->b=value(active+1600);r->c=value(active+800);
  filled=i+1;if(filled==n)recording=0;
 }else if(waiting&&shadow==0){TIM3(16)=0;recording=1;waiting=0;}
 active=shadow;ix=(ix+step)%2400;shadow=ix;preload(ix);
}
static void setup(u32 f,u32 m,u32 dt){
 REG(0xe000e180)=1<<25; TIM1(0)=0;TIM1(68)=0;
 RCC(12)=1<<11;RCC(12)=0;
 freq=f;amp=m;dead=dt;arr=36000/f;n=20*f;step=2400/n;
 PORT(0,4)=(PORT(0,4)&~0xfff)|(STAGE<10?0x44b:0xbbb);
 if(STAGE>=11)PORT(1,4)=(PORT(1,4)&0xfffff)|0xbbb00000;
 if(STAGE>=13){
  TIM3(0)=0;TIM3(44)=65535;TIM3(40)=0;
  TIM3(24)=0x0201;TIM3(28)=0x0201;TIM3(32)=0x3131;
  TIM3(20)=1;TIM3(16)=0;TIM3(0)=1;
 }
 TIM1(40)=0;TIM1(44)=STAGE<7?2*arr-1:arr;
 TIM1(48)=STAGE<7?0:1;
 TIM1(24)=0x6868;TIM1(28)=0x68;
 TIM1(32)=STAGE<10?1:STAGE==10?0x111:0x555;
 active=0;shadow=ix=step;
 if(STAGE<7)TIM1(52)=2*value(0);else preload(0);
 TIM1(0)=STAGE<7?128:144;
 TIM1(20)=1;
 if(STAGE>=7){TIM1(36)=arr;TIM1(0)=176;}
 if(STAGE>=9)preload(step);
 TIM1(16)=0;REG(0xe000e280)=1<<25;
 if(STAGE>=9){TIM1(12)=1;REG(0xe000e100)=1<<25;}
 TIM1(68)=0x8000|(STAGE<12?0:dt==2?136:dt==3?172:dt==4?196:205);
 TIM1(0)|=1;
}
static void capture(void){
 filled=0;waiting=1;
 while(waiting||recording){}
 str("BEGIN");col(++serialno);col(n);str("\n");
 for(u32 i=0;i<n;i++){
  volatile Frame *r=&store[i];number(i);col(r->idx);col(r->a);col(r->b);col(r->c);
  for(u32 j=0;j<4;j++)col(r->edge[j]);
  col(r->flags);str("\n");
 }
 str("END");col(serialno);str("\n");
}
void reset(void){
 for(u32 *p=&__begin;p<&__end;p++)*p=0;
 clock72();LED(1);
 if(STAGE==1)for(;;){}
 if(STAGE==2)for(;;){for(volatile int i=0;i<BLINK*6000;i++){} PORT(2,12)^=1<<13;}
 if(STAGE<=4){
  REG(0xe000e014)=71999;REG(0xe000e018)=0;REG(0xe000e010)=7;
  for(u32 last=0;;)if(ms-last>=BLINK){last=ms;str("ms,");number(last);str("\n");}
 }
 setup(10,AMP,2);
 if(STAGE==8){for(u32 k=0;k<2400;k++){number(k);col(10000+sine[k]);str("\n");}}
 if(STAGE==15){status();capture();}
 for(;;){
  if(STAGE>=13&&STAGE<15&&!waiting&&!recording&&!filled)waiting=1;
  if(STAGE>=16&&(U(0)&32)){
   int c=U(4);
   if(c=='?')status();
   else if(c=='!'){status();capture();}
   else if(c>='a'&&c<='k'){
    int k=c-'a';
    setup(k<8?10:8+2*(k-8),k<3?4+2*k:9,k<4?2:k<8?k-2:5);status();
   }else str("ERR\n");
  }
 }
}
