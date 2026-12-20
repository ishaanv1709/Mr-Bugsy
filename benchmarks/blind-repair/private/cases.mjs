// Compact fixture notation. Integers are parsed as numbers.
function parse(s) {
  return s.split('|').map(row=>row.split(' ').map(token=>/^-?\d+$/.test(token)?Number(token):token))
}
export const cases={
ledger:[
'i 2 bill z 20 9|b 1 bill a 40 5|p 3 pay 12',
'z 1 bill z 4 7|a 1 bill A 4 5|p 1 pay 6',
'p 1 pay 12|i 2 bill z 7 9|b 3 bill a 2 6',
'p 1 pay 20|i 1 bill a 0 7|r 2 refund p 8',
'i 0 bill z 1 5|j 0 bill a 4 10|p 0 pay 12|r 1 refund p 8',
'i 1 bill x 5 12|p 2 pay 10|q 3 pay 9|r 4 refund p 6',
'i 1 bill a 0 9|p 2 pay 5|q 3 pay 14|r 4 refund p 3|s 4 refund q 9',
'p 1 pay 7|r 3 refund p 3|s 4 refund p 5|u 5 refund p 4',
'r 1 refund p 1|p 2 pay 4|r 3 refund p 2|i 4 bill a 4 10|j 5 bill a 2 2',
'p 8 pay 1|p 3 pay 8|j 2 bill a 7 10|q 3 pay 3|q 3 pay 7',
'a 0 pay 3|b 1 pay 4|c 2 pay 5|i 3 bill z 1 6|r 4 refund a 3',
'p 0 pay 1|q 0 pay 8|i 1 bill z 2 5|j 2 bill b 0 3|r 3 refund p 1|s 4 refund q 2'
].map(s=>({events:parse(s)})),
scheduling:[
'a 0 book R 1 5|b 1 book R 5 9|c 1 book S 2 5',
'a 1 book R 3 5|b 2 book R 2 7|c 2 book R 4 5',
'a 0 book R 5 10|b 1 book R 6 7|c 1 book R 7 9|d 2 cancel a',
'a 0 book R 6 10|b 0 book R 10 12|c 1 book R 8 11|d 1 book R 7 9|e 2 cancel a',
'a 1 book R 3 7|b 2 book R 3 5|c 3 cancel a|d 4 cancel b|e 7 cancel a',
'a 1 book R 6 10|b 2 book R 4 8|c 4 cancel a',
'a 1 book R 6 10|b 1 book R 6 9|c 2 move a R 8 12|d 3 move a S 5 6',
'a 1 book R 6 10|b 1 book R 6 9|c 2 move b S 8 12|d 3 book S 7 9',
'a 1 book R 6 10|b 1 book S 5 9|c 2 move a S 7 8|d 2 book R 8 9',
'a 1 book R 6 10|b 1 book R 6 9|c 2 cancel b|d 2 cancel a|e 3 cancel b',
'a 3 book S 5 8|a 1 book X 2 3|b 2 book S 1 5|c 2 move a X 1 2|d 2 book R 2 4|e 2 move d X 1 2',
'c 3 cancel a|a 0 book R 6 8|b 1 book R 6 8|d 2 book R 6 8|e 3 move b X 4 5|f 3 move b R 2 3'
].map(s=>({rooms:['R','S'],events:parse(s)})),
inventory:[
'a 1 order W z 1 a 2 z 2|b 2 order X a 2',
'a 0 order W a 2 a 2|b 1 order W a 3',
'a 1 order W z 2 b 1|b 2 order W z 3|c 3 ship a z 1',
'a 1 order W b 4|b 2 order W b 2|c 2 order W b 2|r 3 receive W b 3',
'a 1 order W a 3|b 2 order W a 2|s 2 ship a a 1|c 3 cancel a',
'a 1 order W b 1 a 2|c 2 cancel a|r 3 receive W b 1|s 4 ship a a 1',
'a 0 order W z 4 a 1|s 1 ship a z 3|t 2 ship a z 2|u 3 ship a b 1',
'a 0 order W z 4 a 1|s 1 ship a z 4|t 2 ship a a 1|c 3 cancel a',
'a 1 order X a 1 z 1|r 2 receive X z 1|r 3 receive W z 2|b 4 cancel a',
'a 4 order W a 3|a 1 order X a 3|b 2 order W a 3|r 3 receive X a 1',
'a 1 order W b 2 z 4|b 2 order W z 1|r 3 receive W b 3|c 4 cancel b',
'a 0 order W a 2|b 1 order W a 3|c 1 order W a 2|d 2 cancel a|e 3 ship c a 1'
].map(s=>({stock:[['W','z',4],['X','a',2],['W','a',3],['W','b',0]],events:parse(s).map(row=>{
if(row[2]!=='order')return row
const lines=[]
for(let i=4;i<row.length;i+=2)lines.push(row.slice(i,i+2))
return [...row.slice(0,4),lines]
})})),
usage:[
'a 0 use 0 12|b 9 use 9 6|c 10 use 10 8',
'a 10 use 10 4|b 20 use 20 22',
'a 2 use 2 6|b 12 use 12 9|c 22 use 22 20',
'a 2 use 2 10|b 40 use 40 31',
'a 12 use 10 21|b 15 use 2 8|c 25 adjust b -4',
'a 1 use 0 6|b 2 adjust a -7|c 3 adjust a -6|d 4 adjust a 17',
'a 9 close 0|b 10 close 0|c 11 close 0|d 12 use 9 4',
'a 1 use 0 5|b 30 close 2|c 31 adjust a -9|d 32 use 19 4|e 33 use 30 17',
'a 1 use 5 1|a 6 use 5 1|b 7 adjust a 1|c 8 use 8 14',
'b 10 adjust a 5|a 1 use 1 9|c 10 close 0|b 70 adjust a 3',
'a 0 use 0 4|b 10 use 10 5|c 12 adjust b 2',
'a 10 use 1 4|b 10 close 0|c 10 adjust a 3|d 10 use 0 8|e 10 use 10 29'
].map((s,i)=>({period:10,base:i===10?0:10,first:i===10?0:4,low:2,high:5,events:parse(s)}))
}
