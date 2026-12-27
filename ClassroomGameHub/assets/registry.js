'use strict';
/* Game Registry: nơi duy nhất khai báo game. Thêm game mới = thêm một mục ở đây (và thêm vào tools/build.py).
   format: 'abcd' = câu hỏi 4 đáp án, 'words' = danh sách từ Anh – Việt. key: nơi game đọc "đề gần đây". */
(()=>{
const solo=['solo'],both=['solo','team'],p4=[1,2,3,4];
const g=(id,name,vi,path,desc,o)=>Object.assign({id,name,vi,path,desc,thumb:`thumbs/${id}.webp`,players:p4,modes:both,minutes:'3–5',format:'abcd',vocab:true,status:'ok',keywords:''},o);
window.HUB_GAMES=[
g('english-millionaire','English Millionaire','Cờ Tỷ Phú Việt Nam','english-millionaire/index.html','Trả lời đúng để đi cờ, mua đất, xây nhà.',{key:'em.recent',modes:solo,minutes:'5–8',vocab:false,added:1,keywords:'co ty phu monopoly ban co xuc xac'}),
g('adventure','Adventure Island','Đảo phiêu lưu','adventure/index.html','Vượt đảo qua từng trạm câu hỏi.',{key:'ep.recent',modes:solo,minutes:'',vocab:false,added:2,keywords:'dao phieu luu kho bau'}),
g('treasure','Treasure Divers','Thợ lặn săn kho báu','treasure/index.html','Lặn sâu dần và gom kho báu.',{key:'td.recent',minutes:'5–8',vocab:false,added:3,keywords:'tho lan bien dai duong ocean'}),
g('fishing','Word Fishing','Câu cá từ vựng','fishing/index.html','Nhận ra nghĩa của từ để câu cá.',{key:'wf.recent',modes:solo,minutes:'2–5',format:'words',added:4,keywords:'cau ca tu vung ho ca'}),
g('boat','Boat Rescue','Giải cứu con thuyền','boat/index.html','Hai đội tát nước, giữ thuyền nổi.',{key:'br.recent',modes:['team'],players:[4],minutes:'5–8',added:5,keywords:'thuyen nuoc hai doi'}),
g('sack','Sack Race','Nhảy bao bố sân trường','sack/index.html','Đúng thì bật nhảy về đích.',{key:'sr.recent',added:6,keywords:'bao bo dua san truong'}),
g('chicken','Chicken Chase','Đại náo bắt gà','chicken/index.html','Đúng thì đuổi bắt gà về chuồng.',{key:'cc.recent',added:7,keywords:'bat ga nong trai'}),
g('piggy','Piggy Rescue','Đại náo lùa heo','piggy/index.html','Đúng thì lùa được heo về chuồng.',{key:'pg.recent',added:8,keywords:'heo lon nong trai lua heo'}),
g('kite','Kite Festival','Đại chiến thả diều','kite/index.html','Đúng thì diều bay cao hơn.',{key:'kf.recent',added:9,keywords:'tha dieu bau troi'}),
g('buffalo','Cloud Buffalo','Đại chiến trâu bay','buffalo/index.html','Cưỡi trâu từ làng quê lên mây.',{key:'cb.recent',added:10,keywords:'trau bay may lang que'}),
g('paperboat','Paper Boat Race','Đại chiến thuyền giấy','vc/Vietnamese-Childhood/PaperBoatRace/index.html','Đua thuyền giấy trên kênh làng.',{key:'pb.recent',added:11,keywords:'thuyen giay tuoi tho dua'}),
g('stilt','Stilt Race','Đại chiến đi cà kheo','vc/Vietnamese-Childhood/StiltRace/index.html','Bước cà kheo về đích hội làng.',{key:'sr.recent',added:12,keywords:'ca kheo tuoi tho dua hoi lang'}),
g('banana','Banana Leaf Slide','Đại chiến trượt lá chuối','vc/Vietnamese-Childhood/BananaLeafSlide/index.html','Trượt đồi cỏ trên tàu lá chuối.',{key:'bl.recent',added:13,keywords:'truot la chuoi tuoi tho doi co'}),
g('broom','Crazy Broom','Đại chiến chổi thần','broom/dist/CrazyBroom/index.html','Thi quét sạch lá sân trường.',{key:'broom.recent',added:14,keywords:'choi quet la san truong'})
];
})();
