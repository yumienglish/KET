/* =====================================================================
   KET Adventure – DỮ LIỆU BÀI HỌC
   ---------------------------------------------------------------------
   • OPEN_WEEK: tuần đang mở (tự tính từ OPEN_WEEK_SET + OPEN_DATES – xem "MỞ TUẦN" bên dưới). Mỗi tuần thêm 1 bài vào LESSONS.
     Các bài tuần trước vẫn mở để học sinh xem lại.
   • Chữ highlight (bấm xem nghĩa) viết trong {{từ}} hoặc {{khoá|chữ hiển thị}}; khoá phải có trong VOCAB.
   • newWords = danh sách "New words" đầu bài (để chép vở): chỉ từ A2 trở lên / liên quan ngữ pháp,
     A1 chỉ lấy khi ít gặp. Từ nằm trong câu hỏi, đề bài KHÔNG đưa vào (vẫn highlight được).
   • ai: tên hình minh hoạ ChatGPT img/ai/<tên>.jpg (chưa có thì tự ẩn) · cheer: mẹo linh vật nói (chỉ ghi khi là mẹo thật, KHÔNG lặp lại đề; không có cheer thì không có bong bóng)
   • Đáp án nhiều cách viết đúng thì ngăn bằng dấu |   (show = đáp án hiện cho HS xem)
   ===================================================================== */
/* ---- MỞ TUẦN ----
   OPEN_WEEK_SET = tuần mở tay (như trước đây). OPEN_DATES = ngày TỰ MỞ từng tuần (0h giờ Việt Nam), VD { 3: '2026-12-01', 4: '2026-12-08' }:
   đến ngày đó tuần tự mở, không cần sửa số. Chỉ tự mở khi tuần đó đã có bài. Tuần chưa mở vẫn xem trước được bằng ?preview. */
const OPEN_WEEK_SET = 5;
// Đợt mở hiện tại bắt đầu từ tuần này (05/12 cô mở 2 tuần một lúc: 4 + 5). Tuần trong đợt hiện "🆕 New" (không "Missed"), nút This week trỏ tuần chưa làm đầu tiên của đợt.
// Mở tuần mới: đặt NEW_FROM = số tuần đầu tiên của đợt mới.
// 11/12: tuần 6 (4.1) tự mở 0h 13/12 (sau buổi 12/12) → từ ngày đó đợt mới = tuần 6; trước đó vẫn là đợt 4–5.
// 17/12: tuần 7 (4.2) tự mở 0h 20/12 (sau buổi 19/12) → từ ngày đó đợt mới = tuần 7.
// 18/12: tuần 8 (Units 1–4 Revision) tự mở 0h 27/12 (sau buổi 26/12) → từ ngày đó đợt mới = tuần 8.
const NEW_FROM = Date.now() >= Date.parse('2026-12-27T00:00:00+07:00') ? 8 : Date.now() >= Date.parse('2026-12-19T00:00:00+07:00') ? 7 : Date.now() >= Date.parse('2026-12-13T00:00:00+07:00') ? 6 : 4;
const OPEN_DATES = { 6: '2026-12-13', 7: '2026-12-19', 8: '2026-12-27' };

// Máy chủ nhận bài (Code.gs dùng chung với các trang BTVN khác)
const SCRIPT_URL = 'https://script.google.com/macros/s/AKfycbyAom9bBpL0ms0VD7_bz5w691011llkFzttYSjKDyRyMCjLLeUZ4EZGGJLtLMFWuiV4sA/exec';

/* ---------- TỪ MỚI: w = từ đọc to, ipa, vi = nghĩa tiếng Việt ---------- */
const VOCAB = {
  'reasons':        { w: 'reasons', ipa: '/ˈriːzənz/', vi: 'những lý do' },
  'important':      { w: 'important', ipa: '/ɪmˈpɔːtənt/', vi: 'quan trọng' },
  'true':           { w: 'true', ipa: '/truː/', vi: 'đúng, thật' },
  'always':         { w: 'always', ipa: '/ˈɔːlweɪz/', vi: 'luôn luôn' },
  'be there for you': { w: 'be there for you', ipa: '/bi ðeə fə juː/', vi: 'luôn ở bên cạnh, sẵn sàng giúp bạn' },
  'alone':          { w: 'alone', ipa: '/əˈləʊn/', vi: 'một mình' },
  'funny':          { w: 'funny', ipa: '/ˈfʌni/', vi: 'buồn cười, vui nhộn' },
  'text messages':  { w: 'text messages', ipa: '/tekst ˈmesɪdʒɪz/', vi: 'tin nhắn (điện thoại)' },
  'tell lies':      { w: 'tell lies', ipa: '/tel laɪz/', vi: 'nói dối' },
  'go shopping':    { w: 'go shopping', ipa: '/ɡəʊ ˈʃɒpɪŋ/', vi: 'đi mua sắm' },
  'forget':         { w: 'forget', ipa: '/fəˈɡet/', vi: 'quên' },
  'together':       { w: 'together', ipa: '/təˈɡeðə/', vi: 'cùng nhau' },
  'chat':           { w: 'chat', ipa: '/tʃæt/', vi: 'trò chuyện, tán gẫu' },
  'for hours':      { w: 'for hours', ipa: '/fər ˈaʊəz/', vi: 'hàng giờ liền' },
  'favourite':      { w: 'favourite', ipa: '/ˈfeɪvərɪt/', vi: 'yêu thích nhất' },
  'fridge':         { w: 'fridge', ipa: '/frɪdʒ/', vi: 'tủ lạnh' },
  'party':          { w: 'party', ipa: '/ˈpɑːti/', vi: 'bữa tiệc (số nhiều: parties)' },
  'without':        { w: 'without', ipa: '/wɪˈðaʊt/', vi: 'không có, thiếu' },
  'laugh':          { w: 'laugh', ipa: '/lɑːf/', vi: 'cười (thành tiếng)' },
  'spelling':       { w: 'spelling', ipa: '/ˈspelɪŋ/', vi: 'đánh vần, chính tả' },
  'letters':        { w: 'letters', ipa: '/ˈletəz/', vi: 'chữ cái' },
  'famous':         { w: 'famous', ipa: '/ˈfeɪməs/', vi: 'nổi tiếng' },
  'tennis player':  { w: 'tennis player', ipa: '/ˈtenɪs ˌpleɪə/', vi: 'vận động viên quần vợt' },
  'film star':      { w: 'film star', ipa: '/ˈfɪlm stɑː/', vi: 'ngôi sao điện ảnh' },
  'cartoon':        { w: 'cartoon', ipa: '/kɑːˈtuːn/', vi: 'phim hoạt hình' },
  'footballer':     { w: 'footballer', ipa: '/ˈfʊtbɔːlə/', vi: 'cầu thủ bóng đá' },
  'popular':        { w: 'popular', ipa: '/ˈpɒpjələ/', vi: 'được nhiều người yêu thích' },
  'band':           { w: 'band', ipa: '/bænd/', vi: 'ban nhạc' },
  'teenagers':      { w: 'teenagers', ipa: '/ˈtiːneɪdʒəz/', vi: 'thanh thiếu niên (13–19 tuổi)' },
  'best friend':    { w: 'best friend', ipa: '/ˌbest ˈfrend/', vi: 'bạn thân nhất' },
  'complete':       { w: 'complete', ipa: '/kəmˈpliːt/', vi: 'hoàn thành, điền cho đủ' },
  'information':    { w: 'information', ipa: '/ˌɪnfəˈmeɪʃən/', vi: 'thông tin' },
  'meet':           { w: 'meet', ipa: '/miːt/', vi: 'gặp, gặp nhau' },
  'special':        { w: 'special', ipa: '/ˈspeʃəl/', vi: 'đặc biệt' },
  'river':          { w: 'river', ipa: '/ˈrɪvə/', vi: 'dòng sông' },
  'help sb with sth': { w: 'help someone with something', ipa: '/help ˈsʌmwʌn wɪð ˈsʌmθɪŋ/', vi: 'giúp ai làm việc gì (VD: help me with my homework – giúp mình làm bài tập)' },

  /* 1.2 Borrow this! */
  'borrow':         { w: 'borrow', ipa: '/ˈbɒrəʊ/', vi: 'mượn (của ai đó)' },
  'lend':           { w: 'lend', ipa: '/lend/', vi: 'cho (ai) mượn' },
  'give back':      { w: 'give back', ipa: '/ɡɪv ˈbæk/', vi: 'trả lại' },
  'magazines':      { w: 'magazines', ipa: '/ˌmæɡəˈziːnz/', vi: 'tạp chí' },
  'make-up':        { w: 'make-up', ipa: '/ˈmeɪk ʌp/', vi: 'đồ trang điểm' },
  'mistakes':       { w: 'mistakes', ipa: '/mɪˈsteɪks/', vi: 'lỗi sai' },
  'correct':        { w: 'correct', ipa: '/kəˈrekt/', vi: 'đúng; sửa (cho đúng)' },
  'adjective':      { w: 'adjective', ipa: '/ˈædʒɪktɪv/', vi: 'tính từ (từ miêu tả người, vật)' },
  'amazing':        { w: 'amazing', ipa: '/əˈmeɪzɪŋ/', vi: 'tuyệt vời, đáng kinh ngạc' },
  'free':           { w: 'free', ipa: '/friː/', vi: 'rảnh rỗi (không bận)' },
  'horrible':       { w: 'horrible', ipa: '/ˈhɒrəbl/', vi: 'kinh khủng, rất dở' },
  'pleased':        { w: 'pleased', ipa: '/pliːzd/', vi: 'vui, hài lòng' },
  'popular':        { w: 'popular', ipa: '/ˈpɒpjələ/', vi: 'được nhiều người yêu thích' },
  'sick':           { w: 'sick', ipa: '/sɪk/', vi: 'ốm, bệnh' },
  'worried':        { w: 'worried', ipa: '/ˈwʌrid/', vi: 'lo lắng' },
  'rock concert':   { w: 'rock concert', ipa: '/ˈrɒk ˌkɒnsət/', vi: 'buổi hoà nhạc rock' },
  'flu':            { w: 'flu', ipa: '/fluː/', vi: 'bệnh cúm' },
  'sweet':          { w: 'sweet', ipa: '/swiːt/', vi: 'viên kẹo (danh từ)' },
  'postcard':       { w: 'postcard', ipa: '/ˈpəʊstkɑːd/', vi: 'bưu thiếp' },
  'flat':           { w: 'flat', ipa: '/flæt/', vi: 'căn hộ' },

  /* 2.1 For sale + 2.2 Shopping from home */
  'bookshop':       { w: 'bookshop', ipa: '/ˈbʊkʃɒp/', vi: 'hiệu sách' },
  'chemist':        { w: 'chemist', ipa: '/ˈkemɪst/', vi: 'hiệu thuốc (bán cả dầu gội, xà phòng…)' },
  'department store': { w: 'department store', ipa: '/dɪˈpɑːtmənt stɔː/', vi: 'cửa hàng bách hoá (bán đủ thứ)' },
  'market':         { w: 'market', ipa: '/ˈmɑːkɪt/', vi: 'chợ' },
  'sports shop':    { w: 'sports shop', ipa: '/ˈspɔːts ʃɒp/', vi: 'cửa hàng đồ thể thao' },
  'catalogue':      { w: 'catalogue', ipa: '/ˈkætəlɒɡ/', vi: 'cuốn danh mục hàng (xem hình rồi đặt mua)' },
  'price list':     { w: 'price list', ipa: '/ˈpraɪs lɪst/', vi: 'bảng giá' },
  'size':           { w: 'size', ipa: '/saɪz/', vi: 'cỡ, kích cỡ (S, M, L…)' },
  'in the sale':    { w: 'in the sale', ipa: '/ɪn ðə seɪl/', vi: 'đang được giảm giá' },
  'leather':        { w: 'leather', ipa: '/ˈleðə/', vi: 'da (thuộc) – VD: giày da' },
  'customers':      { w: 'customers', ipa: '/ˈkʌstəməz/', vi: 'khách hàng' },
  'luggage':        { w: 'luggage', ipa: '/ˈlʌɡɪdʒ/', vi: 'hành lý' },
  'suitcases':      { w: 'suitcases', ipa: '/ˈsuːtkeɪsɪz/', vi: 'va li' },
  'competition':    { w: 'competition', ipa: '/ˌkɒmpəˈtɪʃən/', vi: 'cuộc thi' },
  'prize':          { w: 'prize', ipa: '/praɪz/', vi: 'giải thưởng' },
  'usual':          { w: 'usual', ipa: '/ˈjuːʒuəl/', vi: 'như thường lệ, như mọi khi' },
  'machine':        { w: 'machine', ipa: '/məˈʃiːn/', vi: 'cái máy' },
  'journey':        { w: 'journey', ipa: '/ˈdʒɜːni/', vi: 'chuyến đi' },
  'necessary':      { w: 'necessary', ipa: '/ˈnesəsəri/', vi: 'cần thiết' },
  'interested':     { w: 'interested', ipa: '/ˈɪntrəstɪd/', vi: 'quan tâm, thích' },
  'shampoo':        { w: 'shampoo', ipa: '/ʃæmˈpuː/', vi: 'dầu gội đầu' },
  'spend':          { w: 'spend', ipa: '/spend/', vi: 'tiêu (tiền); dành (thời gian)' },
  'pairs':          { w: 'pairs', ipa: '/peəz/', vi: 'đôi (giày, tất…)' },
  'singular':       { w: 'singular', ipa: '/ˈsɪŋɡjələ/', vi: 'số ít (1 cái)' },
  'plural':         { w: 'plural', ipa: '/ˈplʊərəl/', vi: 'số nhiều (2 cái trở lên)' },
  // Tuần 4 – 3.1 Breakfast, lunch and dinner
  'grapes':         { w: 'grapes', ipa: '/ɡreɪps/', vi: 'quả nho' },
  'steak':          { w: 'steak', ipa: '/steɪk/', vi: 'bít tết, miếng thịt bò' },
  'mushrooms':      { w: 'mushrooms', ipa: '/ˈmʌʃruːmz/', vi: 'nấm' },
  'curry':          { w: 'curry', ipa: '/ˈkʌri/', vi: 'món cà ri' },
  'yogurt':         { w: 'yogurt', ipa: '/ˈjɒɡət/', vi: 'sữa chua' },
  'lemonade':       { w: 'lemonade', ipa: '/ˌleməˈneɪd/', vi: 'nước chanh (có ga)' },
  'snack':          { w: 'snack', ipa: '/snæk/', vi: 'bữa ăn nhẹ, đồ ăn vặt' },
  'healthy':        { w: 'healthy', ipa: '/ˈhelθi/', vi: 'tốt cho sức khoẻ' },
  'taste':          { w: 'taste', ipa: '/teɪst/', vi: 'có vị; nếm' },
  'prefer':         { w: 'prefer', ipa: '/prɪˈfɜː/', vi: 'thích hơn' },
  'dessert':        { w: 'dessert', ipa: '/dɪˈzɜːt/', vi: 'món tráng miệng' },
  'quarter':        { w: 'quarter', ipa: '/ˈkwɔːtə/', vi: 'một phần tư; 15 phút' },
  'half past':      { w: 'half past', ipa: '/hɑːf pɑːst/', vi: 'rưỡi (… giờ 30)' },
  'puzzle':         { w: 'puzzle', ipa: '/ˈpʌzl/', vi: 'trò đố, ô chữ' },
  // Tuần 5 – 3.2 Food at festivals
  'festival':       { w: 'festival', ipa: '/ˈfestɪvl/', vi: 'lễ hội' },
  'throw':          { w: 'throw', ipa: '/θrəʊ/', vi: 'ném' },
  'plastic':        { w: 'plastic', ipa: '/ˈplæstɪk/', vi: 'nhựa, ni lông' },
  'oldest clothes': { w: 'oldest clothes', ipa: '/ˈəʊldɪst kləʊðz/', vi: 'quần áo cũ nhất' },
  'trucks':         { w: 'trucks', ipa: '/trʌks/', vi: 'xe tải' },
  'lasts':          { w: 'lasts', ipa: '/lɑːsts/', vi: 'kéo dài' },
  'fireworks':      { w: 'fireworks', ipa: '/ˈfaɪəwɜːks/', vi: 'pháo hoa' },
  'local':          { w: 'local', ipa: '/ˈləʊkl/', vi: 'của địa phương' },
  'crown':          { w: 'crown', ipa: '/kraʊn/', vi: 'vương miện' },
  'candles':        { w: 'candles', ipa: '/ˈkændlz/', vi: 'nến' },
  'electric':       { w: 'electric', ipa: '/ɪˈlektrɪk/', vi: 'chạy bằng điện' },
  'instead':        { w: 'instead', ipa: '/ɪnˈsted/', vi: 'thay vào đó' },
  'public holiday': { w: 'public holiday', ipa: '/ˌpʌblɪk ˈhɒlədeɪ/', vi: 'ngày lễ (cả nước được nghỉ)' },
  'New Year’s Eve': { w: 'New Year’s Eve', ipa: '/njuː jɪəz iːv/', vi: 'đêm giao thừa' },
  'disappointed':   { w: 'disappointed', ipa: '/ˌdɪsəˈpɔɪntɪd/', vi: 'thất vọng' },
  'traditional':    { w: 'traditional', ipa: '/trəˈdɪʃənl/', vi: 'truyền thống' },
  'comfortable':    { w: 'comfortable', ipa: '/ˈkʌmftəbl/', vi: 'thoải mái, êm' },
  'ambulance':      { w: 'ambulance', ipa: '/ˈæmbjələns/', vi: 'xe cứu thương' },
  'picnic':         { w: 'picnic', ipa: '/ˈpɪknɪk/', vi: 'buổi dã ngoại' },
  // ---- Tuần 6 – 4.1 A real adventure ----
  'cousin':         { w: 'cousin', ipa: '/ˈkʌzən/', vi: 'anh / chị / em họ' },
  'fishing trip':   { w: 'fishing trip', ipa: '/ˈfɪʃɪŋ trɪp/', vi: 'chuyến đi câu cá' },
  'decide':         { w: 'decide', ipa: '/dɪˈsaɪd/', vi: 'quyết định (quá khứ: decided)' },
  'creek':          { w: 'creek', ipa: '/kriːk/', vi: 'con lạch, suối nhỏ' },
  'immediately':    { w: 'immediately', ipa: '/ɪˈmiːdiətli/', vi: 'ngay lập tức' },
  'find out':       { w: 'find out', ipa: '/faɪnd aʊt/', vi: 'phát hiện ra, biết được (quá khứ: found out)' },
  'dangerous':      { w: 'dangerous', ipa: '/ˈdeɪndʒərəs/', vi: 'nguy hiểm' },
  'adventure':      { w: 'adventure', ipa: '/ədˈventʃə/', vi: 'cuộc phiêu lưu' },
  'become':         { w: 'become', ipa: '/bɪˈkʌm/', vi: 'trở nên, trở thành (quá khứ: became)' },
  'rich':           { w: 'rich', ipa: '/rɪtʃ/', vi: 'giàu có' },
  'hunting':        { w: 'hunting', ipa: '/ˈhʌntɪŋ/', vi: 'săn bắn, đi săn' },
  'bears':          { w: 'bears', ipa: '/beəz/', vi: 'những con gấu' },
  'wild animals':   { w: 'wild animals', ipa: '/waɪld ˈænɪməlz/', vi: 'thú hoang dã' },
  'mean':           { w: 'mean', ipa: '/miːn/', vi: 'có nghĩa là' },
  // Tuần 7 – 4.2 A mini-adventure
  'coach':          { w: 'coach', ipa: '/kəʊtʃ/', vi: 'xe khách, xe du lịch' },
  'on time':        { w: 'on time', ipa: '/ɒn taɪm/', vi: 'đúng giờ' },
  'motorway':       { w: 'motorway', ipa: '/ˈməʊtəweɪ/', vi: 'đường cao tốc' },
  'save money':     { w: 'save money', ipa: '/seɪv ˈmʌni/', vi: 'tiết kiệm tiền' },
  'reach':          { w: 'reach', ipa: '/riːtʃ/', vi: 'đến, tới (một nơi)' },
  'share':          { w: 'share', ipa: '/ʃeə/', vi: 'dùng chung, chia sẻ' },
  'practise':       { w: 'practise', ipa: '/ˈpræktɪs/', vi: 'luyện tập' },
  'presents':       { w: 'presents', ipa: '/ˈprezənts/', vi: 'những món quà' },
  'cathedral':      { w: 'cathedral', ipa: '/kəˈθiːdrəl/', vi: 'nhà thờ lớn' },
  'art gallery':    { w: 'art gallery', ipa: '/ˈɑːt ˌɡæləri/', vi: 'phòng trưng bày tranh' },
  'half an hour':   { w: 'half an hour', ipa: '/ˌhɑːf ən ˈaʊə/', vi: 'nửa tiếng' },
  // Tuần 8 – Units 1–4 Revision
  'celebrate':      { w: 'celebrate', ipa: '/ˈselɪbreɪt/', vi: 'ăn mừng, kỷ niệm' },
  'midnight':       { w: 'midnight', ipa: '/ˈmɪdnaɪt/', vi: 'nửa đêm (12 giờ đêm)' },
  'new moon':       { w: 'new moon', ipa: '/ˌnjuː ˈmuːn/', vi: 'trăng non (ngày mùng 1 âm lịch)' },
  'full moon':      { w: 'full moon', ipa: '/ˌfʊl ˈmuːn/', vi: 'trăng tròn (rằm)' },
  'red envelopes':  { w: 'red envelopes', ipa: '/red ˈenvələʊps/', vi: 'phong bao lì xì đỏ' },
  'sweet rice':     { w: 'sweet rice', ipa: '/swiːt raɪs/', vi: 'xôi ngọt, cơm nếp ngọt' },
  'pocket':         { w: 'pocket', ipa: '/ˈpɒkɪt/', vi: 'túi quần, túi áo' },
  'trainers':       { w: 'trainers', ipa: '/ˈtreɪnəz/', vi: 'giày thể thao' },
  'medicines':      { w: 'medicines', ipa: '/ˈmedsənz/', vi: 'thuốc (chữa bệnh)' },
  'supermarket':    { w: 'supermarket', ipa: '/ˈsuːpəmɑːkɪt/', vi: 'siêu thị' },
  'lucky':          { w: 'lucky', ipa: '/ˈlʌki/', vi: 'may mắn' },
  'dish':           { w: 'dish', ipa: '/dɪʃ/', vi: 'món ăn (cũng là đĩa)' },
};

/* ---------- BÀI HỌC THEO TUẦN ---------- */
const LESSONS = {
  1: {
    code: '1.1', title: 'Friends for ever', unit: 'Unit 1 · Friends',
    newWords: ['be there for you', 'alone', 'text messages', 'tell lies', 'forget', 'chat', 'for hours', 'help sb with sth', 'without', 'special'],
    ex: [
      /* Exercise 1 – tự đánh giá, chạm vào tranh (sách: Ex 1) */
      { id: '1', type: 'reasons',
        title: 'Twelve reasons why friends are great!',
        how: 'Here are some {{reasons}} why friends are {{important}}. Which are {{true}} for you? Tap them! Then choose the best reason ⭐.',
        img: 'reasons.jpg',
        // vùng chạm trên tranh: [trái, trên, phải, dưới] theo % kích thước tranh
        zones: {
          1: [0, 15.4, 30.4, 39.2], 2: [30.8, 16.3, 55.4, 43.8], 3: [55.8, 15, 82.1, 43.3], 4: [82.1, 19.2, 100, 40],
          5: [0, 40, 32.9, 65.8], 6: [32.9, 44.2, 54.2, 70], 8: [71.7, 43.3, 100, 66.7], 7: [50.8, 44.6, 71.7, 65.8],
          9: [0, 66.3, 26.7, 100], 10: [26.7, 73.3, 52.5, 98.3], 11: [52.5, 67.1, 77.5, 100], 12: [77.5, 67.9, 100, 98.3],
        },
        reasons: {
          1: 'Friends are {{always}} {{be there for you|there for you}}.',
          2: 'It isn’t fun to watch television {{alone}}.',
          3: 'You get {{funny}} {{text messages}} from them.',
          4: 'They don’t {{tell lies|tell you lies}}.',
          5: 'You have someone to {{go shopping}} with.',
          6: 'Friends don’t {{forget}} your birthday.',
          7: 'It’s great to go on the PlayStation {{together}}.',
          8: 'You can {{chat}} about football {{for hours}}.',
          9: 'Your best friend has your {{favourite}} ice cream in the {{fridge}}.',
          10: 'They {{help sb with sth|help you with}} your homework.',
          11: '{{party|Parties}} {{without}} your friends aren’t good!',
          12: 'Friends make you {{laugh}}.',
        } },

      /* Exercise 2 – nghe đánh vần (sách: Ex 3) */
      { id: '3', type: 'spell', track: '1-02', ai: 'k1-spelling',
        title: 'Pronunciation: spelling',
        how: '{{spelling|Spelling}} is {{important}} in the Key exam. Listen and write down the {{letters}} you hear. What {{famous}} names do the letters spell?',
        items: [
          { key: 'Novak Djokovic', hint: 'a {{tennis player}}' },
          { key: 'Penelope Cruz', hint: 'a {{film star}}' },
          { key: 'Bart Simpson', hint: 'a boy in a {{cartoon}}' },
          { key: 'Taye Taiwo', hint: 'a {{footballer}}' },
          { key: 'The Hobbit', hint: 'a {{popular}} film' },
          { key: 'The Foo Fighters', hint: 'an American {{band}}' },
        ] },

      /* Exercise 3 – nghe điền thông tin (sách: Ex 4) */
      { id: '4', type: 'info', track: '1-03', ai: 'k1-best-friends',
        title: 'Listening: best friends',
        how: 'Listen to Maria asking four {{teenagers}} about their {{best friend|best friends}}. {{complete|Complete}} the {{information}}.',
        people: [
          { name: 'Matt', img: 'matt.jpg', color: '#3a86ff', rows: [
            { q: '{{best friend|Best friend}} is', ex: 'Jonny' },
            { q: 'How old is he?', key: '13|thirteen', show: '13' },
            { q: 'What do they do {{together}}?', key: 'play football|football|play soccer|playing football|they play football', show: 'play football' },
          ] },
          { name: 'Elena', img: 'elena.jpg', color: '#ff4d8d', rows: [
            { q: '{{best friend|Best friend}} is', key: 'Raquel', show: 'Raquel' },
            { q: 'When do they {{meet}}?', key: 'every day|everyday|meet every day|every day at school|every day and at weekends', show: 'every day' },
          ] },
          { name: 'Kelly-Anne', img: 'kelly.jpg', color: '#e9a800', rows: [
            { q: '{{best friend|Best friend}} is', key: 'Vicky', show: 'Vicky' },
            { q: 'Why is she {{special}}?', key: 'her sister|sister|she is her sister|she is her little sister|she is my sister|my sister|she is kelly anne s sister|she s her sister', show: 'She’s her sister.' },
            { q: 'How old is Kelly-Anne?', key: '13|thirteen', show: '13' },
          ] },
          { name: 'Tom', img: 'tom.jpg', color: '#2bb673', rows: [
            { q: '{{best friend|Best friend}} is', key: 'Lucky|his dog|Lucky his dog|his dog Lucky|Lucky the dog|Lucky a dog|Lucky dog|Lucky my dog', show: 'Lucky (his dog)' },
            { q: 'Where do they go {{together}}?', key: 'to the river|river|go to the river|to river', show: 'to the river' },
          ] },
        ] },

      /* Exercise 4 – speaking: nghe câu hỏi (không chữ) và ghi âm câu trả lời (sách: Ex 5) */
      { id: '5', type: 'speak', ai: 'k1-speaking',
        title: 'Speaking: answer Maria’s questions',
        how: 'Listen to Maria’s questions. There is no text, so listen carefully! Then record a short answer about <b>your</b> best friend.',
        tip: { title: 'Useful words', lines: ['Well …', 'That’s easy.', 'That’s difficult.', 'That’s right.'] },
        clips: [
          { audio: '1-04-q1', q: 'What’s your best friend called?' },
          { audio: '1-04-q2', q: 'Can you spell that?' },
          { audio: '1-04-q3', q: 'How old is he or she?' },
          { audio: '1-04-q4', q: 'When do you meet?' },
          { audio: '1-04-q5', q: 'Where do you go together?' },
          { audio: '1-04-q6', q: 'What do you do together?' },
          { audio: '1-04-q7', q: 'Why is your friend special?', newWord: 'special' },
        ] },
    ],
  },

  /* ===================== TUẦN 2 – 1.2 Borrow this! ===================== */
  2: {
    code: '1.2', title: 'Borrow this!', unit: 'Unit 1 · Friends',
    newWords: ['borrow', 'magazines', 'make-up', 'amazing', 'free', 'horrible', 'pleased', 'popular', 'sick', 'worried', 'rock concert', 'flu', 'sweet'],
    // Ô ngữ pháp: tiếng Việt, rất ngắn. Ví dụ KHÔNG trùng câu / động từ trong bài tập.
    grammar: `
      <h4>1. Câu hỏi Yes/No</h4>
      <ul>
        <li><b>be</b>, <b>can</b>: đưa lên trước chủ ngữ. <i>You are tired. → <b>Are</b> you tired?</i> · <i><b>Can</b> she swim?</i></li>
        <li><b>have got</b>: <b>Have/Has</b> đứng đầu, <b>got</b> đứng sau chủ ngữ. <i><b>Has</b> Tom <b>got</b> a cat?</i></li>
        <li>Động từ thường: thêm <b>Do / Does</b> ở đầu. <i><b>Do</b> you like pizza? · <b>Does</b> she play tennis?</i></li>
      </ul>
      <h4>2. Câu hỏi có từ để hỏi (What, Where, When, Who, Why, How…)</h4>
      <ul>
        <li>Từ để hỏi đứng đầu, phần sau giống câu Yes/No.</li>
        <li><i>What <b>is</b> his name? · Where <b>can</b> we eat? · What time <b>does</b> the film start?</i></li>
      </ul>
      <h4>3. Rủ bạn làm gì</h4>
      <ul>
        <li><b>How about + V-ing…?</b> <i>How about <b>going</b> to the park?</i></li>
        <li><b>Why don’t we + V…?</b> <i>Why don’t we <b>play</b> football?</i></li>
      </ul>`,
    ex: [
      /* Mission 1 – sách Ex 1: 2 câu hỏi → ghi âm trả lời (câu hỏi hiện chữ) */
      { id: '1', type: 'speak', ai: 'k2-lend',
        title: 'Speaking: lending things',
        how: 'Read the questions and record your answers. Use the key words to help you.',
        tip: { title: 'Key words', lines: ['books', 'clothes', 'computer games', 'DVDs', 'magazines', 'make-up', 'money'] },
        clips: [
          { q: 'What things do you {{lend}} your friends?' },
          { q: 'Do they always {{give back|give them back}}?' },
        ] },

      /* Mission 2 – sách Ex 4: tìm câu sai, viết lại cho đúng (khung từ để chèn) */
      { id: '4', type: 'fixit', ai: 'k2-mistakes',
        title: 'Find the mistakes',
        how: 'Students wrote these questions. Five have {{mistakes}} and two are {{correct}}. Is each question right or wrong? {{correct|Correct}} the wrong ones. The words in the box can help you.',
        vi: 'Chọn ✅ nếu câu đúng, ❌ nếu câu sai. Câu sai thì viết lại cho đúng (chạm vào từ trong khung để chèn).',
        bank: ['do', 'does', 'are', 'is', 'did', 'meet', 'meeting'],
        items: [
          { t: 'When you want to come here?', fix: 'When do you want to come here?', h: 'Câu hỏi với động từ thường (want) cần thêm trợ động từ.' },
          { t: 'Where you are now?', fix: 'Where are you now?', h: 'Với động từ be: be đứng trước chủ ngữ.' },
          { t: 'How about meet me at 7 o’clock?', fix: 'How about meeting me at 7 o’clock?|How about meeting me at seven o’clock?', h: 'Sau How about, động từ phải đổi dạng. Xem mục 3 trong ô Grammar.' },
          { t: 'Why don’t we meet at the station?', fix: null },
          { t: 'Why you think it is interesting?', fix: 'Why do you think it is interesting?', h: 'Câu hỏi với động từ thường (think) cần thêm trợ động từ.' },
          { t: 'What do you want to buy?', fix: null },
          { t: 'Who he does like?', fix: 'Who does he like?', h: 'Xem lại trật tự: trợ động từ đứng TRƯỚC chủ ngữ.' },
        ] },

      /* Mission 3 – sách Ex 5: viết câu hỏi từ gợi ý */
      { id: '5', type: 'write', ai: 'k2-questions',
        title: 'Make questions',
        how: 'Write the questions. Add the missing words.',
        example: { cue: 'Why / you / happy?', a: 'Why are you happy?' },
        items: [
          { cue: 'Where / you / live?', key: 'Where do you live?', h: 'live là động từ thường → cần trợ động từ.' },
          { cue: 'What / your dad’s / first name?', key: 'What’s your dad’s first name?|What is your dad’s first name?', h: 'Thiếu động từ be.' },
          { cue: 'When / this lesson / finish?', key: 'When does this lesson finish?', h: 'Chủ ngữ số ít (this lesson) + động từ thường.' },
          { cue: 'Who / special friend?', key: 'Who is your special friend?|Who’s your special friend?', h: 'Thiếu động từ be và một từ chỉ “của bạn”.' },
          { cue: 'How / lending me …?', re: '^how about lending me [a-z]', show: 'How about lending me your bike (tomorrow)?', h: 'Rủ / nhờ bạn: How about + V-ing…? Thêm đồ vật em muốn mượn ở cuối.' },
        ] },

      /* Mission 4 – sách Ex 6: điền tính từ (khung từ bên cạnh) + chạm tìm thêm 3 tính từ */
      { id: '6', type: 'fill', ai: 'k2-feelings',
        title: 'Vocabulary: adjectives',
        how: 'Complete the sentences with an {{adjective}} from the box. There is one extra adjective.',
        box: ['amazing', 'free', 'horrible', '~lucky', 'pleased', 'popular', 'sick', 'true', 'worried'],
        example: 'Maria’s so [[lucky]] – she’s got two tickets for tonight’s {{rock concert}}!',
        items: [
          { t: 'My mum’s [[sick]] – she’s in bed with {{flu}}.', h: 'Mẹ đang nằm trên giường vì bị cúm.' },
          { t: 'Are you [[free]] tonight? Let’s go out!', h: 'Rủ đi chơi tối nay → hỏi bạn có bận không.' },
          { t: 'This {{sweet}} is really [[horrible]]! Can I have a different one?', h: 'Muốn đổi viên kẹo khác → viên này thế nào?' },
          { t: 'I’m really [[pleased]] to see you. How are you?', h: 'Gặp bạn thì cảm thấy thế nào?' },
          { t: 'Don’t look so [[worried]] – I’m not angry!', h: 'Đọc vế sau: “I’m not angry!” Bạn kia đang có vẻ mặt ra sao?' },
          { t: 'Your new phone is [[amazing]]! I want one.', h: 'Em cũng muốn có một cái → nó rất…' },
          { t: 'Why is this cartoon so [[popular]]? I think it’s really boring!', h: 'Nhiều người thích xem, nhưng bạn này thấy chán.' },
        ],
        // phần 2: chạm 3 tính từ khác trong các câu (new cũng là tính từ → chấp nhận)
        adj: { how: 'Find three more adjectives in the sentences. Tap them!', valid: ['different', 'angry', 'boring', 'new'], show: 'different, angry, boring (new is OK too)' } },

      /* Mission 5 – Exam folder 1: Listening Part 1 (mỗi câu 1 đoạn audio, bỏ lời dẫn) */
      { id: 'L', type: 'pick',
        title: 'Listening Part 1: short conversations',
        how: 'Listen to each conversation and choose the right answer (A, B or C).',
        items: [
          { q: 'What is the man buying for his lunch?', audio: '1-05-q1', img: ['l12/q1A.jpg', 'l12/q1B.jpg', 'l12/q1C.jpg'], desc: ['sandwiches', 'soup', 'pizza'], key: 'C', h: 'Có 2 người được nhắc đến. Món nào là của chính người đàn ông?' },
          { q: 'When is Maria’s party?', audio: '1-05-q2', opts: ['2 Wednesday', '4 Friday', '5 Saturday'], key: 'A', h: 'Sinh nhật và bữa tiệc có thể khác ngày. Nghe câu cuối của Maria.' },
          { q: 'Which {{postcard}} does the woman choose?', audio: '1-05-q3', img: ['l12/q3A.jpg', 'l12/q3B.jpg', 'l12/q3C.jpg'], desc: ['forest', 'city at night', 'lake'], key: 'A', h: 'Người phụ nữ đổi ý ở cuối đoạn. Nghe câu cuối của cô ấy.' },
          { q: 'How much does the woman pay for the DVD?', audio: '1-05-q4', opts: ['£9.50', '£10.50', '£19.50'], key: 'B', h: 'Có nhiều con số. Câu hỏi là giá của chiếc DVD cô ấy MUA.' },
          { q: 'What did the girl leave at Ben’s {{flat}}?', audio: '1-05-q5', img: ['l12/q5A.jpg', 'l12/q5B.jpg', 'l12/q5C.jpg'], desc: ['jacket', 'books', 'bike lights'], key: 'C', h: 'Nghe kĩ những câu đầu tiên của cô gái.' },
        ] },
    ],
  },

  /* ===================== TUẦN 3 – 2.1 For sale + 2.2 Shopping from home ===================== */
  3: {
    code: '2.1–2.2', title: 'Shopping', unit: 'Unit 2 · Shopping',
    newWords: ['bookshop', 'chemist', 'department store', 'market', 'sports shop', 'catalogue', 'price list', 'size', 'in the sale', 'leather', 'customers', 'luggage', 'competition', 'prize'],
    // Ví dụ trong ô Grammar KHÔNG trùng danh từ trong bài tập
    grammar: `
      <h4>1. How much / How many</h4>
      <ul>
        <li><b>How many</b> + danh từ <b>đếm được</b> (số nhiều): <i>How <b>many</b> apples have you got?</i></li>
        <li><b>How much</b> + danh từ <b>không đếm được</b>: <i>How <b>much</b> water do you drink?</i></li>
        <li>Hỏi giá: <b>How much is / are …?</b> <i>How much <b>is</b> this hat?</i></li>
      </ul>
      <h4>2. some / any</h4>
      <ul>
        <li><b>some</b>: câu khẳng định, lời mời, nhờ, rủ. <i>I’ve got <b>some</b> pens. · Can I have <b>some</b> juice?</i></li>
        <li><b>any</b>: câu phủ định và câu hỏi. <i>I haven’t got <b>any</b> pens. · Is there <b>any</b> milk?</i></li>
      </ul>
      <h4>3. Số nhiều</h4>
      <ul>
        <li>Thường thêm <b>-s</b>: <i>cat → cats</i></li>
        <li>Tận cùng <b>-s, -ss, -sh, -ch, -x</b> → thêm <b>-es</b>: <i>dish → dishes, watch → watches</i></li>
        <li>Phụ âm + <b>o</b> → <b>-es</b>: <i>hero → heroes</i> · Phụ âm + <b>y</b> → <b>-ies</b>: <i>story → stories</i> (nhưng <i>toy → toys</i>)</li>
        <li>Bất quy tắc: <i>child → children, foot → feet</i> · Không đếm được: chỉ có 1 dạng (<i>milk, juice</i>)</li>
      </ul>`,
    ex: [
      /* Mission 1 – 2.1 Ex 1: nối nhóm đồ vật với tên cửa hàng */
      { id: '1', type: 'pick', noLetter: true,
        title: 'Vocabulary: shops',
        how: 'Where can you buy these things? Match each group of things to a shop.',
        opts: ['bookshop', 'chemist', 'department store', 'market', 'sports shop'],
        items: [
          { pic: 'w3/s1.jpg', key: 'D', h: 'Đồ ăn tươi: cá, rau, hoa quả, phô mai.' },
          { pic: 'w3/s2.jpg', key: 'A', h: 'Sách, bản đồ, thiệp, tạp chí.' },
          { pic: 'w3/s3.jpg', key: 'B', h: 'Thuốc ho, dầu gội, xà phòng.' },
          { pic: 'w3/s4.jpg', key: 'C', h: 'Ví, thắt lưng, áo len, máy ảnh, ô… rất nhiều loại đồ khác nhau.' },
          { pic: 'w3/s5.jpg', key: 'E', h: 'Bóng, vợt, giày chạy.' },
        ] },

      /* Mission 2 – 2.1 Ex 3 (cô đổi): chạm chọn much / many, hỏi – đáp tự soạn */
      { id: '3', type: 'choose', ai: 'k3-howmuch',
        title: 'Grammar: How much? How many?',
        how: 'Choose <b>much</b> or <b>many</b>. Read the answer too – it can help you!',
        choices: ['much', 'many'],
        example: { t: 'How [[much]] chocolate do you eat?', a: 'Not much – maybe one bar a week.' },
        items: [
          { t: 'How [[many]] T-shirts have you got?', a: 'About twenty. I love T-shirts!', h: 'T-shirts có -s → đếm được hay không đếm được?' },
          { t: 'How [[much]] money do you {{spend}} on sweets?', a: 'Not much. About £2 a week.', h: 'Không ai nói “two moneys” → money đếm được không?' },
          { t: 'How [[many]] DVDs did you buy last month?', a: 'Three. They were all cartoons!', h: 'Đếm được: one DVD, two DVDs…' },
          { t: 'How [[much]] {{shampoo}} do you use?', a: 'A lot! I’ve got very long hair.', h: 'Dầu gội là chất lỏng → không đếm từng cái được.' },
          { t: 'How [[many]] people are there in your family?', a: 'Four: Mum, Dad, my brother and me.', h: 'people là số nhiều của person (one person, two people).' },
          { t: 'How [[much]] time do you spend on your phone?', a: 'About two hours a day.', h: 'time (thời gian) không đếm được.' },
          { t: 'How [[many]] {{pairs}} of shoes are there in your room?', a: 'Five pairs – two of them are trainers.', h: 'one pair, two pairs… → đếm được.' },
          { t: 'How [[much]] is this bag?', a: 'It’s £15.', h: 'Câu này hỏi GIÁ của cái túi. Xem mục 1 trong ô Grammar.' },
        ] },

      /* Mission 3 – 2.1 Ex 7: đọc 8 mẩu chữ A–H, chọn mẩu nói ý 1–5 */
      { id: '7', type: 'pick', letters: 8, cheer: 'Read carefully – look for words with the same meaning! 👀',
        title: 'Reading: what does it say?',
        how: 'Look at texts A–H. Which text (A–H) says this (1–5)?',
        gallery: [
          { L: 'A', img: 'w3/rA.jpg' }, { L: 'B', img: 'w3/rB.jpg' }, { L: 'C', img: 'w3/rC.jpg' }, { L: 'D', img: 'w3/rD.jpg' },
          { L: 'E', img: 'w3/rE.jpg' }, { L: 'F', img: 'w3/rF.jpg' }, { L: 'G', img: 'w3/rG.jpg' }, { L: 'H', img: 'w3/rH.jpg' },
        ],
        items: [
          { q: 'Things are cheaper than {{usual}} today.', key: 'G', h: 'Rẻ hơn mọi ngày → tìm chữ nói về giảm giá.' },
          { q: 'You get a drink with this meal.', key: 'D', h: 'Tìm một đồ uống trong các mẩu chữ.' },
          { q: 'Call the number if you are {{interested}} in any of these.', key: 'H', h: 'Call = gọi điện → mẩu chữ nào có số điện thoại?' },
          { q: 'It costs nothing to leave your car if you are shopping here.', key: 'B', h: 'costs nothing = free (miễn phí). leave your car = đỗ xe.' },
          { q: 'Do not put this in a {{machine}}.', key: 'A', h: 'machine ở đây là máy giặt. Mẩu chữ nào nói về cách giặt?' },
        ] },

      /* Mission 4 – 2.2 Ex 3: nghe hội thoại, điền 5 con số (bỏ câu hỏi ý chính – cô chọn) */
      { id: '2', type: 'fill', track: '1-07', ai: 'k3-phone',
        title: 'Listening: ordering on the phone',
        how: 'Sally is ordering things from a sportswear {{catalogue}}. Listen and write the missing numbers.',
        items: [
          { pre: [['Kevin', 'Good morning. Sportswear, Kevin speaking. How can I help you?'],
                  ['Sally', 'Hi. I’ve got your {{catalogue}} here, but I can’t find the {{price list}}. Can you give me some prices?'],
                  ['Kevin', 'Of course. Please tell me the page number you’re looking at.']],
            who: 'Sally', t: 'OK. The first thing is on page [[14|fourteen]] and it’s the football shirt, the blue and red one.', h: 'Số trang của chiếc áo bóng đá – nghe Sally nói “page …”.' },
          { who: 'Kevin', t: 'OK. The small and medium {{size|sizes}} are £22.65 and large and extra large are £ [[26.40|26.4|twenty six forty]].', h: 'Có 2 giá: £22.65 là cỡ nhỏ và vừa. Em cần giá cỡ lớn.' },
          { pre: [['Sally', 'Right. I’d like to order one, please, size small.'],
                  ['Kevin', 'Fine. Have you got any more things to order?']],
            who: 'Sally', t: 'Yes, I’d like some trainers. They’re on page [[57|fifty seven]]. How much are the black and purple ones at the top of the page?', h: 'Số trang của đôi giày – nghe kĩ cả hai chữ số.' },
          { who: 'Kevin', t: 'Well, they were £49.50 but they’re {{in the sale}} now, so they’re only £ [[18.95|eighteen ninety five]]. But we don’t have any left in small sizes. What shoe size are you?', h: '£49.50 là giá cũ. Giá bây giờ (in the sale) là bao nhiêu?' },
          { who: 'Sally', t: 'I’m a [[38|thirty eight]].', h: 'Cỡ giày của Sally.' },
        ],
        after: [['Kevin', 'Let me check. Wow, you’re lucky! We’ve got one pair in that size.'],
                ['Sally', 'Great. Well, that’s all I need. My name and address is …']] },

      /* Mission 5 – 2.2 Ex 5: some / any (chạm chọn) */
      { id: '5', type: 'choose', ai: 'k3-someany', cheer: 'Positive, negative or a question? 🤔',
        title: 'Grammar: some or any?',
        how: 'Complete the sentences with <b>some</b> or <b>any</b>.',
        choices: ['some', 'any'],
        example: { t: 'I can’t find [[any]] sunglasses I like here.' },
        items: [
          { t: 'There are [[some]] nice jackets in the shops at the moment.', h: 'Đây là câu khẳng định.' },
          { t: 'Are there [[any]] yellow surfing T-shirts in the sale?', h: 'Đây là câu hỏi.' },
          { t: 'I want to buy [[some]] trainers, please.', h: 'Câu khẳng định (em muốn mua).' },
          { t: 'Mum, can you lend me [[some]] money?', h: 'Câu hỏi nhưng thật ra là lời NHỜ. Xem mục 2 trong ô Grammar.' },
          { t: 'Let’s get [[some]] sandwiches.', h: 'Let’s… là lời rủ, câu khẳng định.' },
          { t: 'Has that website got [[any]] special prices?', h: 'Câu hỏi bình thường (hỏi thông tin).' },
          { t: 'Why don’t we buy [[some]] new DVDs?', h: '“Why don’t we…?” là lời RỦ, không phải câu hỏi thật.' },
          { t: 'There isn’t [[any]] bread left – can you get [[some]] in town?', h: 'Vế 1 là câu phủ định, vế 2 là lời nhờ.' },
        ] },

      /* Mission 6 – 2.2 Activity: Picture puzzle (số ít + số nhiều, chữ cái cuối → câu bí mật) */
      { id: 'A', type: 'plural',
        title: 'Picture puzzle',
        how: 'Write the {{singular}} and {{plural}} forms of the word for each picture.',
        example: { img: 'w3/a1.jpg', s: 'map', p: 'maps' },
        items: [
          { img: 'w3/a2.jpg', s: 'camera', p: 'cameras', h: 'Chỉ cần thêm -s.' },
          { img: 'w3/a3.jpg', s: 'bus', p: 'buses', h: 'Tận cùng -s → thêm -es.' },
          { img: 'w3/a4.jpg', s: 'dress', p: 'dresses', h: 'Tận cùng -ss → thêm -es.' },
          { img: 'w3/a5.jpg', s: 'book', p: 'books', h: 'Chỉ cần thêm -s.' },
          { img: 'w3/a6.jpg', s: 'bicycle|bike', p: 'bicycles|bikes', h: 'Chỉ cần thêm -s.' },
          { img: 'w3/a7.jpg', s: 'fly', p: 'flies', h: 'Phụ âm + y → bỏ y, thêm -ies.' },
          { img: 'w3/a8.jpg', s: 'rice', p: 'rice', h: 'Gạo không đếm được → chỉ có 1 dạng, không thêm -s.' },
          { img: 'w3/a9.jpg', s: 'box', p: 'boxes', h: 'Tận cùng -x → thêm -es.' },
          { img: 'w3/a10.jpg', s: 'banana', p: 'bananas', h: 'Chỉ cần thêm -s.' },
          { img: 'w3/a11.jpg', s: 'arm', p: 'arms', h: 'Chỉ cần thêm -s.' },
          { img: 'w3/a12.jpg', s: 'glass', p: 'glasses', h: 'Tận cùng -ss → thêm -es.' },
          { img: 'w3/a13.jpg', s: 'tomato', p: 'tomatoes', h: 'Phụ âm + o → thêm -es.' },
          { img: 'w3/a14.jpg', s: 'potato', p: 'potatoes', h: 'Phụ âm + o → thêm -es.' },
          { img: 'w3/a15.jpg', s: 'lion', p: 'lions', h: 'Chỉ cần thêm -s.' },
        ],
        // ô chữ: chữ cái CUỐI của từ số ít, nhóm 4 – 3 – 4 – 4
        puzzle: { how: 'The last letter of each singular word goes in the boxes. They make four words. What do the words say?', groups: [4, 3, 4, 4], key: 'pass key exam soon', show: 'PASS KEY EXAM SOON' } },

      /* Mission 7 – Exam folder 2: Reading Part 1 (biển báo gõ lại cho rõ) */
      { id: 'R', type: 'pick', letters: 8, cross: 'D',
        title: 'Reading Part 1: notices',
        how: 'Which notice (A–H) says this (1–5)?',
        gallery: [
          { L: 'A', html: 'Buy train tickets at machine<br>when office is closed', cls: 'nt-box' },
          { L: 'B', html: '<b>FOR SALE</b><br>Boy’s bike, only 2 months old<br>Half usual price', cls: 'nt-left' },
          { L: 'C', html: 'TICKETS FOR TONIGHT’S<br>CONCERT ARE ON SALE HERE<br><small>FROM 7 PM</small>', cls: 'nt-grey' },
          { L: 'D', html: 'PLEASE PUT ALL {{luggage|LUGGAGE}}<br>ABOVE YOUR SEAT', cls: 'nt-box' },
          { L: 'E', html: '<b>SALE ENDS NEXT TUESDAY –<br>15% OFF EVERYTHING UNTIL THEN</b>', cls: 'nt-dark' },
          { L: 'F', html: 'UNDER 16s GOLF {{competition|COMPETITION}}<br><b>FIRST {{prize|PRIZE}} £30!</b>', cls: 'nt-box' },
          { L: 'G', html: 'SPEND £50 AND GET A<br><b class="big">FREE</b> SPORTS BAG', cls: 'nt-round' },
          { L: 'H', html: 'POOL OPENING HOURS NOW LONGER:<br>7 am – 10 pm (was 8.45 pm)', cls: 'nt-grey2' },
        ],
        example: { q: 'Do not leave any {{suitcases}} on the floor.', key: 'D' },
        items: [
          { q: 'It is possible to swim later in the evening now.', key: 'H', h: 'swim → tìm nơi bơi. later → giờ mở cửa thay đổi thế nào?' },
          { q: 'This is cheaper because it isn’t new.', key: 'B', h: 'isn’t new → đồ đã dùng rồi.' },
          { q: 'All our prices are lower for a short time.', key: 'E', h: 'All our prices = mọi món. for a short time = chỉ đến một ngày nào đó thôi.' },
          { q: 'You can pay for your {{journey}} in a different way if {{necessary}}.', key: 'A', h: 'journey = chuyến đi (tàu, xe). Nếu quầy bán vé đóng cửa thì sao?' },
          { q: 'If you are 15 or younger, you may win some money.', key: 'F', h: '15 or younger → tìm biển có giới hạn tuổi.' },
        ] },
    ],
  },

  /* ===================== TUẦN 4 – 3.1 Breakfast, lunch and dinner ===================== */
  4: {
    code: '3.1', title: 'Breakfast, lunch and dinner', unit: 'Unit 3 · Food and drink',
    newWords: ['grapes', 'steak', 'mushrooms', 'curry', 'yogurt', 'lemonade', 'healthy', 'taste', 'prefer', 'dessert'],
    // Ví dụ trong ô Grammar KHÔNG trùng câu / danh từ / giờ trong bài tập
    grammar: `
      <h4>1. like (hiện tại đơn)</h4>
      <ul>
        <li>I / You / We / They <b>like</b> … · He / She / It <b>likes</b> … <i>She <b>likes</b> tennis.</i></li>
        <li>Phủ định: <b>don’t / doesn’t like</b> (sau doesn’t, like KHÔNG thêm -s). <i>My dad <b>doesn’t like</b> cats.</i></li>
        <li>Câu hỏi: <b>Do / Does</b> … <b>like</b> …? <i><b>Does</b> your brother <b>like</b> rice?</i></li>
      </ul>
      <h4>2. Nói giờ</h4>
      <ul>
        <li>Đọc số: <i>9.20 = nine twenty</i></li>
        <li><b>past</b> = hơn, <b>to</b> = kém: <i>9.15 = (a) {{quarter}} past nine · 9.30 = {{half past}} nine · 9.45 = (a) quarter to ten · 9.50 = ten to ten</i></li>
      </ul>`,
    ex: [
      /* Mission 1 – 3.1 Ex 1: ô chữ đồ ăn theo tranh, cột vàng = RESTAURANT */
      { id: '1', type: 'xword', cheer: 'Type one letter in each square – the word must fit! 🧩',
        title: 'Vocabulary: food puzzle',
        how: 'Look at the photos. Write the food words in the {{puzzle}}, one letter in each square. Some letters are there to help you.',
        pics: ['w4/food1.jpg', 'w4/food2.jpg'],
        rows: [
          { pat: 'G_____', y: 1, key: 'grapes', h: 'Tranh 4: quả nhỏ, mọc thành chùm.' },
          { pat: 'A___E', y: 4, key: 'apple', h: 'Tranh 4: quả màu đỏ hoặc xanh.' },
          { pat: 'F__H', y: 2, key: 'fish', h: 'Tranh 6.' },
          { pat: 'T____O', y: 4, key: 'tomato', h: 'Tranh 3: quả màu đỏ (số ít).' },
          { pat: 'C_______E', y: 6, key: 'chocolate', h: 'Tranh 7: thanh kẹo màu nâu.' },
          { pat: 'B____R', y: 1, key: 'burger', h: 'Tranh 2: bánh mì tròn kẹp thịt.' },
          { pat: 'O____E', y: 1, key: 'orange', h: 'Tranh 4: quả màu cam.' },
          { pat: 'S___D', y: 1, key: 'salad', h: 'Tranh 3: bát rau trộn.' },
          { pat: 'S______H', y: 2, key: 'sandwich', h: 'Tranh 2: bánh mì cắt chéo, kẹp nhân.' },
          { pat: 'S___K', y: 1, key: 'steak', h: 'Tranh 6: miếng thịt bò nướng.' },
        ],
        secret: { how: 'Read the letters in the yellow squares. What’s the word?', key: 'restaurant', show: 'RESTAURANT', h: 'Đọc các chữ trong cột vàng từ trên xuống. Nếu chưa ra từ có nghĩa, xem lại các hàng ở trên.' } },

      /* Mission 2 – 3.1 Ex 2: nghe từng từ, xếp vào âm /ɪ/ (chicken) hay /iː/ (cheese) */
      { id: '2', type: 'choose', cheer: 'Short sound or long sound? Say the word out loud! 🗣️',
        title: 'Pronunciation: chicken or cheese?',
        how: 'Tap 🔊 and listen to each word. Is the sound like <b>chicken</b> /ɪ/ (short) or <b>cheese</b> /iː/ (long)?',
        choices: ['/ɪ/ chicken', '/iː/ cheese'],
        items: [
          { audio: 'w-beans', t: '<b>beans</b> [[/iː/ cheese]]', h: 'Chữ ea thường đọc dài.' },
          { audio: 'w-bin', t: '<b>bin</b> [[/ɪ/ chicken]]', h: 'Nghe lại: âm i rất ngắn.' },
          { audio: 'w-biscuit', t: '<b>biscuit</b> [[/ɪ/ chicken]]', h: 'Nghe lại âm đầu: bis- đọc ngắn.' },
          { audio: 'w-chips', t: '<b>chips</b> [[/ɪ/ chicken]]', h: 'Một chữ i giữa hai phụ âm → thường đọc ngắn.' },
          { audio: 'w-dinner', t: '<b>dinner</b> [[/ɪ/ chicken]]', h: 'Nghe lại âm din-.' },
          { audio: 'w-eat', t: '<b>eat</b> [[/iː/ cheese]]', h: 'Chữ ea thường đọc dài.' },
          { audio: 'w-feel', t: '<b>feel</b> [[/iː/ cheese]]', h: 'Chữ ee luôn đọc dài.' },
          { audio: 'w-fill', t: '<b>fill</b> [[/ɪ/ chicken]]', h: 'So sánh với feel: fill ngắn hơn.' },
          { audio: 'w-fish', t: '<b>fish</b> [[/ɪ/ chicken]]', h: 'Một chữ i giữa hai phụ âm → thường đọc ngắn.' },
          { audio: 'w-leave', t: '<b>leave</b> [[/iː/ cheese]]', h: 'Chữ ea thường đọc dài.' },
          { audio: 'w-live', t: '<b>live</b> [[/ɪ/ chicken]]', h: 'So sánh với leave: live ngắn hơn.' },
          { audio: 'w-meal', t: '<b>meal</b> [[/iː/ cheese]]', h: 'Chữ ea thường đọc dài.' },
          { audio: 'w-meat', t: '<b>meat</b> [[/iː/ cheese]]', h: 'Chữ ea thường đọc dài.' },
          { audio: 'w-seat', t: '<b>seat</b> [[/iː/ cheese]]', h: 'So sánh với sit: seat dài hơn.' },
          { audio: 'w-sit', t: '<b>sit</b> [[/ɪ/ chicken]]', h: 'So sánh với seat: sit ngắn hơn.' },
          { audio: 'w-tea', t: '<b>tea</b> [[/iː/ cheese]]', h: 'Chữ ea thường đọc dài.' },
        ] },

      /* Mission 3 – 3.1 Ex 4: nghe Jack và Katie, ai …? (câu 7 cả hai) */
      { id: '4', type: 'choose', track: '1-10',
        title: 'Listening: Jack or Katie?',
        how: 'Listen to Jack and Katie talking about food and drink. Who …?',
        choices: ['Jack', 'Katie', 'Both'],
        items: [
          { t: 'always has a big breakfast? [[Jack]]', h: 'Ai nói “I eat lots for breakfast every morning”?' },
          { t: 'buys a cake for a {{snack}}? [[Katie]]', h: 'Nghe đoạn nói về đường đến trường.' },
          { t: 'has chips or pizza for lunch? [[Katie]]', h: 'Jack hỏi, người kia trả lời “Yes, nearly every day”.' },
          { t: 'thinks salad is good for you? [[Jack]]', h: 'Ai nói salad “is healthy”?' },
          { t: 'prefers water to juice? [[Jack]]', h: 'Ai nói nước lọc “is better for you than juice”?' },
          { t: 'doesn’t like coffee or tea? [[Katie]]', h: 'Ai nói trà và cà phê “taste horrible”?' },
          { t: 'loves chocolate? [[Both]]', h: 'Nghe kĩ câu trả lời “I love it too”.' },
          { t: 'doesn’t like ice cream? [[Katie]]', h: 'Ai nói kem làm răng bị lạnh?' },
        ] },

      /* Mission 4 – 3.1 Ex 8: nối cách đọc giờ với đồng hồ */
      { id: '8', type: 'pick', letters: 6, cheer: '“past” = after the hour, “to” = before the next hour ⏰',
        title: 'Telling the time',
        how: 'Match the times with the clocks.',
        gallery: [
          { L: 'A', img: 'w4/ca.jpg' }, { L: 'B', img: 'w4/cb.jpg' }, { L: 'C', img: 'w4/cc.jpg' },
          { L: 'D', img: 'w4/cd.jpg' }, { L: 'E', img: 'w4/ce.jpg' }, { L: 'F', img: 'w4/cf.jpg' },
        ],
        items: [
          { q: 'seven forty-five; {{quarter}} to eight', key: 'C', h: 'Kim ngắn gần số 8, kim dài chỉ số 9.' },
          { q: 'one forty-two; eighteen minutes to two', key: 'F', h: 'Kim dài gần số 8 (40 phút), kim ngắn gần số 2.' },
          { q: 'four o’clock', key: 'A', h: 'o’clock = giờ đúng: kim dài chỉ số 12.' },
          { q: 'two fifteen; quarter past two', key: 'D', h: 'Kim dài chỉ số 3 (15 phút), kim ngắn ở số 2.' },
          { q: 'eight minutes past three', key: 'E', h: 'Kim ngắn ở số 3, kim dài mới qua số 1 một chút.' },
          { q: 'five thirty; {{half past}} five', key: 'B', h: 'half past = rưỡi: kim dài chỉ số 6.' },
        ] },

      /* Mission 5 – 3.1 Ex 9: nghe Harry kể về ngày của anh ấy, điền ghi chú */
      { id: '9', type: 'fill', track: '1-11',
        title: 'Listening: Harry’s day',
        how: 'Listen to Harry talking about his day. Complete the notes.',
        example: 'Breakfast at [[8.00 a.m.]]',
        items: [
          { t: 'Breakfast: tea, toast and [[orange juice]]', h: 'Đồ uống uống cùng bánh mì nướng.' },
          { t: 'Lunch at [[1.15|1:15|one fifteen|quarter past one|a quarter past one|13.15]] p.m.', h: 'Nghe câu “I have lunch at …”.' },
          { t: 'Lunch: salad, a cake and [[water]]', h: 'Harry không thích uống nhiều trà hay cà phê trong ngày.' },
          { t: 'Dinner at [[6.30|6:30|six thirty|half past six]] p.m.', h: 'Harry về nhà lúc 5.30. Bữa tối lúc mấy giờ?' },
          { t: 'Dinner: chicken or [[fish]] with rice or pasta', h: 'Một món khác thay cho thịt gà.' },
          { t: 'After dinner: no {{dessert}}, but a cup of [[coffee]]', h: 'Harry không ăn tráng miệng nhưng có uống một thứ.' },
        ] },
    ],
  },

  /* ===================== TUẦN 5 – 3.2 Food at festivals ===================== */
  5: {
    code: '3.2', title: 'Food at festivals', unit: 'Unit 3 · Food and drink',
    newWords: ['festival', 'throw', 'plastic', 'oldest clothes', 'trucks', 'lasts', 'fireworks', 'local', 'crown', 'candles', 'electric', 'instead', 'disappointed', 'traditional', 'comfortable', 'ambulance', 'picnic'],
    grammar: `
      <h4>1. Trạng từ chỉ tần suất</h4>
      <ul>
        <li><b>always</b> 100% · <b>usually</b> 75–90% · <b>often</b> ~55% · <b>sometimes</b> ~25% · <b>never</b> 0%</li>
        <li>Đứng <b>trước</b> động từ thường: <i>He <b>usually</b> walks to school.</i></li>
        <li>Đứng <b>sau</b> động từ be: <i>She is <b>never</b> tired.</i></li>
        <li><b>sometimes</b> còn có thể đứng đầu hoặc cuối câu: <i><b>Sometimes</b> we play chess.</i></li>
      </ul>
      <h4>2. Hiện tại đơn – nhớ lại</h4>
      <ul>
        <li>He / She / It + động từ thêm <b>-s / -es</b>: <i>reads, watches, goes</i></li>
        <li>Phủ định: <b>don’t / doesn’t</b> + động từ nguyên mẫu · be: <b>isn’t / aren’t</b></li>
      </ul>`,
    ex: [
      /* Mission 1 – 3.2 Ex 2: đọc La Tomatina, chọn Right / Wrong */
      { id: '2', type: 'choose', side: true, cheer: 'Find the sentence in the text first, then decide! 🔎',
        title: 'Reading: La Tomatina',
        how: 'Read the text about a {{festival}} in Spain. Are the sentences <b>right</b> or <b>wrong</b>?',
        textTitle: 'La Tomatina', textImg: 'w5/tomatina.jpg',
        text: '<p>Antonio lives in the city of Valencia in Spain. Every year he goes to La Tomatina festival in Buñol, a town near Valencia. The festival is on the last Wednesday in August, when everyone comes into the main square to {{throw}} tomatoes at each other.</p>'
          + '<p>Before the fun begins, people cover the shop windows with {{plastic}}. Antonio always wears his {{oldest clothes}} so he doesn’t get his best clothes dirty. He also always puts his camera in a plastic bag to keep it clean.</p>'
          + '<p>In the morning, {{trucks}} arrive in the main square, the Plaza del Pueblo, bringing more than 100,000 kilos of tomatoes. The fight begins at 11 o’clock and always {{lasts}} for two hours. At exactly 1 o’clock everyone stops. They never throw tomatoes after 1 o’clock. They then usually spend the rest of the day cleaning themselves and the town! In the evening, Antonio usually watches the {{fireworks}}, eats the {{local}} food and sometimes joins in the dancing.</p>',
        choices: ['Right', 'Wrong'],
        items: [
          { t: 'Antonio comes from Buñol. [[Wrong]]', h: 'Đọc câu đầu tiên: Antonio sống ở đâu?' },
          { t: 'The festival is at the beginning of August. [[Wrong]]', h: 'Tìm chữ “the last Wednesday in August”.' },
          { t: 'Antonio never wears his best clothes at the festival. [[Right]]', h: 'Đọc đoạn 2: Antonio mặc quần áo nào?' },
          { t: 'Everyone buys tomatoes from a local shop. [[Wrong]]', h: 'Cà chua đến quảng trường bằng gì?' },
          { t: 'The fight usually lasts for more than two hours. [[Wrong]]', h: 'Trận ném bắt đầu lúc 11 giờ và dừng lúc mấy giờ?' },
          { t: 'The next day everyone cleans the streets. [[Wrong]]', h: 'Họ dọn dẹp vào lúc nào: hôm sau hay ngay hôm đó?' },
          { t: 'Antonio always watches the fireworks. [[Wrong]]', h: 'Đọc kĩ trạng từ trước “watches the fireworks”.' },
          { t: 'Antonio sometimes dances. [[Right]]', h: 'Đọc câu cuối của bài.' },
        ] },

      /* Mission 2 – 3.2 Ex 3: kéo thả always / usually / often / sometimes / never vào chỗ có sẵn trong câu (cô sửa 05/12) */
      { id: '3', type: 'choose', drag: true, cheer: 'Look at the % – then drag the right word into the box! 👆',
        title: 'Grammar: how often?',
        how: 'Drag the right word into each sentence: <b>always</b> (100%), <b>usually</b> (75–90%), <b>often</b> (55%), <b>sometimes</b> (25%) or <b>never</b> (0%).',
        bank: ['always', 'usually', 'often', 'sometimes', 'never'],
        example: { t: 'I [[always]] get up at 9 o’clock. (100%)' },
        items: [
          { t: 'My mum [[usually]] makes cakes on Tuesdays. (75%)', h: '75% = usually.' },
          { t: 'I am [[always]] hungry at lunch time. (100%)', h: '100% = always.' },
          { t: 'I am [[often]] late for dinner. (55%)', h: '55% = often.' },
          { t: 'Pete [[always]] has a party on his birthday. (100%)', h: '100% = always.' },
          { t: 'We [[sometimes]] have fireworks on New Year’s Eve. (25%)', h: '25% = sometimes.' },
          { t: 'Sam [[usually]] meets his friends on New Year’s Eve. (90%)', h: '90% = usually.' },
          { t: 'You [[never]] eat spaghetti with a knife. (0%)', h: '0% = never.' },
        ] },

      /* Mission 3 – 3.2 Ex 4: Santa Lucia – chia động từ, hiện cả đoạn văn như trong sách (para) */
      { id: '4', type: 'fill', para: true, cheer: 'Look at the subject: I, we, they … or he, she, it? 👀',
        title: 'Grammar: Santa Lucia Day',
        how: 'Read about Santa Lucia Day in Sweden. Fill each space with the verb in the correct form.',
        paraTitle: 'Santa Lucia Day',
        example: 'My name is Klara and I [[come]] (come) from Sweden.',
        items: [
          { t: 'On December 13th every year we [[have]] (have) a festival called <i>Santa Lucia</i>. Lucia brings light in the dark winter.', h: 'Chủ ngữ we.' },
          { p: true, t: 'The oldest daughter in each house is Santa Lucia for the day. In the morning all the children go to their parents while they are sleeping. They [[wear]] (wear) white clothes', h: 'Chủ ngữ they.' },
          { t: 'and they [[carry]] (carry) {{candles}}.', h: 'Chủ ngữ they.' },
          { t: 'The girl who is Santa Lucia [[wears]] (wear) a {{crown}} with candles on her head.', h: 'Chủ ngữ là “The girl” (= she).' },
          { t: 'She [[wakes]] (wake) her parents with coffee and special yellow cakes called <i>Lussekattor</i>.', h: 'Chủ ngữ she.' },
          { t: 'Her sisters and brothers [[help]] (help) her.', h: 'Chủ ngữ số nhiều (= they).' },
          { t: 'People [[often ask]] (often ask) me if the candles on the crown are real.', h: 'Trạng từ often đứng trước động từ. People là số nhiều.' },
          { t: 'Now they [[aren’t|are not]] (be not) real, they are {{electric}}.', h: 'Phủ định của be với they.' },
          { t: 'Boys [[don’t wear|do not wear]] (not wear) candles, they have a tall hat {{instead}}.', h: 'Phủ định động từ thường với chủ ngữ số nhiều.' },
          { p: true, t: 'At school we [[choose]] (choose) a girl to be Santa Lucia for the day.', h: 'Chủ ngữ we.' },
          { t: 'We all [[sing]] (sing) a special song.', h: 'Chủ ngữ we.' },
          { t: 'I [[like]] (like) Santa Lucia Day', h: 'Chủ ngữ I.' },
          { t: 'because my school [[always closes]] (always close) early on that day.', h: '“my school” = it → động từ thêm -s. always đứng trước động từ.' },
        ] },

      /* Mission 4 – Writing folder 1 Ex 2: tìm từ viết sai chính tả trong mỗi nhóm rồi sửa (cô thêm 05/12) */
      { id: 'f2', type: 'spot', cheer: 'Read each word slowly – which one looks strange? 🔍',
        title: 'Spelling: find the mistake',
        how: 'One word in each group is spelled wrongly. Tap it and correct the spelling.',
        example: { words: ['favourite', 'diferent', 'disappointed', 'traditional'], bad: 'diferent', key: 'different' },
        items: [
          { words: ['actor', 'nurse', 'painter', 'pilat'], bad: 'pilat', key: 'pilot', h: 'Đây đều là nghề nghiệp. Người lái máy bay viết thế nào?' },
          { words: ['pink', 'white', 'yello', 'grey'], bad: 'yello', key: 'yellow', h: 'Màu vàng: từ này thiếu một chữ cái ở cuối.' },
          { words: ['bath', 'chair', 'bed', 'mirrer'], bad: 'mirrer', key: 'mirror', h: 'Cái gương: xem lại nguyên âm ở cuối từ.' },
          { words: ['husband', 'mother', 'daughter', 'unkle'], bad: 'unkle', key: 'uncle', h: 'Chú / bác: âm /k/ ở đây viết bằng chữ khác.' },
          { words: ['beatiful', 'famous', 'rich', 'single'], bad: 'beatiful', key: 'beautiful', h: 'Xinh đẹp: từ này thiếu một chữ cái ở phần đầu (beau-).' },
          { words: ['television', 'telephon', 'cooker', 'camera'], bad: 'telephon', key: 'telephone', h: 'Điện thoại: thiếu một chữ cái ở cuối.' },
          { words: ['cloudy', 'sunney', 'stormy', 'windy'], bad: 'sunney', key: 'sunny', h: 'Nắng: sun + n + y (không có e).' },
          { words: ['wich', 'who', 'that', 'when'], bad: 'wich', key: 'which', h: 'Giống what, when: bắt đầu bằng wh-.' },
          { words: ['nice', 'friendly', 'comfortable', 'intresting'], bad: 'intresting', key: 'interesting', h: 'Thú vị: in-ter-est-ing (thiếu một chữ cái).' },
          { words: ['hope', 'know', 'think', 'belive'], bad: 'belive', key: 'believe', h: 'Tin tưởng: thiếu một chữ e (be-lie-ve).' },
          { words: ['hospital', 'airport', 'library', 'appartment'], bad: 'appartment', key: 'apartment', h: 'Căn hộ: chỉ có một chữ p.' },
          { words: ['motobike', 'plane', 'train', 'coach'], bad: 'motobike', key: 'motorbike', h: 'Xe máy: motor + bike.' },
          { words: ['becouse', 'except', 'while', 'before'], bad: 'becouse', key: 'because', h: 'Bởi vì: be-cau-se.' },
          { words: ['entrance', 'upstairs', 'adress', 'gate'], bad: 'adress', key: 'address', h: 'Địa chỉ: có hai chữ d và hai chữ s.' },
          { words: ['ambulance', 'scooter', 'bycicle', 'helicopter'], bad: 'bycicle', key: 'bicycle', h: 'Xe đạp: bi- (hai bánh) + cycle.' },
        ] },

      /* Mission 5 – Writing folder 1: Writing Part 6 (đồ ăn, đồ uống) – mỗi chữ cái 1 ô, chữ đầu có sẵn (cô thêm 05/12) */
      { id: 'f6', type: 'cells', cheer: 'Count the boxes – and is it one thing or many (these)? 🔢',
        title: 'Writing Part 6: food and drink',
        how: 'Read the descriptions of some things you can eat or drink. What is the word for each one? The first letter is already there. There is one space for each other letter in the word.',
        example: { q: 'This is a popular fast food that you can eat with chips.', key: 'burger' },
        items: [
          { q: 'It is good to drink this when the weather is hot.', key: 'lemonade', h: 'Đồ uống làm từ chanh, có trong bài 3.1.' },
          { q: 'These are red and you find them on pizza.', key: 'tomatoes', h: 'Quả màu đỏ. “These are” → số nhiều.' },
          { q: 'This fruit is round and has lots of juice.', key: 'orange', h: 'Quả tròn, màu cam.' },
          { q: 'This makes food sweet.', key: 'sugar', h: 'Thứ màu trắng làm đồ ăn ngọt.' },
          { q: 'You often eat these on a {{picnic}}.', key: 'sandwiches', h: 'Bánh mì kẹp. “these” → số nhiều.' },
        ] },
    ],
  },
  /* ===================== TUẦN 6 – 4.1 A real adventure (PDF 27–28; đáp án PDF 167) – cô chọn Ex 2, 3, 4, 5 ===================== */
  6: {
    code: '4.1', title: 'A real adventure', unit: 'Unit 4 · The past',
    newWords: ['cousin', 'fishing trip', 'decide', 'immediately', 'find out', 'dangerous', 'become', 'rich', 'hunting', 'wild animals'],
    // Ví dụ trong ô Grammar KHÔNG trùng động từ / câu trong bài tập
    grammar: `
      <h4>1. Quá khứ đơn (past simple)</h4>
      <ul>
        <li>Việc đã xong trong quá khứ: <i>yesterday, last week, in 2020, two days ago</i></li>
        <li>Có quy tắc: thêm <b>-ed</b>. <i>I <b>watched</b> a film.</i> · Bất quy tắc: học thuộc. <i>eat → <b>ate</b>, have → <b>had</b></i></li>
        <li>be: I / He / She / It <b>was</b> · You / We / They <b>were</b></li>
        <li>Phủ định: <b>didn’t</b> + V nguyên mẫu. <i>We <b>didn’t eat</b> pizza.</i></li>
        <li>Câu hỏi: (Wh-) + <b>did</b> + chủ ngữ + V nguyên mẫu? <i>What <b>did</b> you <b>eat</b>?</i></li>
      </ul>
      <h4>2. Viết đuôi -ed</h4>
      <ul>
        <li>Tận cùng <b>-e</b> → thêm <b>-d</b>: <i>dance → danced</i></li>
        <li>Phụ âm + nguyên âm + phụ âm → <b>gấp đôi</b> chữ cuối: <i>plan → planned</i></li>
        <li>Phụ âm + <b>y</b> → <b>-ied</b>: <i>cry → cried</i> · Nguyên âm + y → thêm -ed: <i>enjoy → enjoyed</i></li>
        <li>Còn lại: thêm <b>-ed</b>: <i>walk → walked</i></li>
      </ul>`,
    ex: [
      /* Mission 1 – 4.1 Ex 2: đọc Skookum Jim, chọn Right / Wrong / Doesn’t say (đáp án 1W 2R 3W 4DS 5W 6DS 7R) */
      { id: '2', type: 'choose', side: true, cheer: 'Can’t find it in the text? Then it’s “Doesn’t say”! 🔎',
        title: 'Reading: Skookum Jim',
        how: 'Read about Skookum Jim. Are the sentences <b>right</b> or <b>wrong</b>? If there is no information, choose <b>Doesn’t say</b>.',
        textTitle: 'A real adventure', textImg: 'w6/skookum.jpg',
        text: '<p>Where did the Canadian Skookum Jim find gold? Well, in August 1896, he found it in a place called Rabbit {{creek|Creek}}, a small river near the Klondike River in Canada and {{become|became}} very {{rich}}. Skookum – his name {{mean|means}} ‘big and strong’ – worked for men who wanted to find gold in Alaska. He and his horses carried their bags over the mountains and showed them where to look for gold.</p>'
          + '<p>Skookum Jim was with his {{cousin}} and sister when he found gold for himself. One day, the family {{decide|decided}} to go on a {{fishing trip}} and Skookum Jim was in the Creek when he saw something in the water. He picked it up. {{immediately|Immediately}}, he knew that it was gold and he was very happy!</p>'
          + '<p>When people {{find out|found out}} about the gold, they all wanted to come to Rabbit Creek. Men travelled from all over the world by ship and by train. They sold their farms and left their homes and families to look for gold. Many people built boats to take them down the rivers to Rabbit Creek.</p>'
          + '<p>It was a {{dangerous}} {{journey}} as the boats were full of the food the people needed. But some people didn’t go only for the gold, they went for the {{adventure}} too.</p>'
          + '<p>Skookum Jim became very rich. He built a large house for his wife and daughter and they stayed at home while he spent the winters {{hunting}} {{bears}} and other {{wild animals}} in the forests.</p>',
        choices: ['Right', 'Wrong', 'Doesn’t say'],
        example: { t: 'Skookum Jim came from Canada. [[Right]]' },
        items: [
          { t: 'Skookum Jim found some gold inside a fish. [[Wrong]]', h: 'Đọc đoạn 2: Skookum Jim thấy vàng ở đâu?' },
          { t: 'People came from everywhere to Rabbit Creek to find gold. [[Right]]', h: 'Đọc đoạn 3: đàn ông đến từ những nơi nào?' },
          { t: 'The men brought their wives and children with them. [[Wrong]]', h: 'Đọc đoạn 3: họ làm gì với nhà cửa và gia đình?' },
          { t: 'The boats were built of wood from the forest. [[Doesn’t say]]', h: 'Bài có nói thuyền làm bằng gì không? Không tìm thấy thông tin → Doesn’t say.' },
          { t: 'Some people only wanted to go for the adventure. [[Wrong]]', h: 'Đọc kĩ câu “didn’t go only for the gold, they went for the adventure too”: chỉ vì phiêu lưu hay vì cả hai?' },
          { t: 'Skookum Jim gave some money to everyone in his family. [[Doesn’t say]]', h: 'Bài có nói Skookum Jim cho ai tiền không?' },
          { t: 'In winter Skookum Jim preferred going on hunting trips to staying at home. [[Right]]', h: 'Đọc câu cuối: mùa đông vợ con ở nhà, còn Skookum Jim làm gì?' },
        ] },

      /* Mission 2 – 4.1 Ex 3: quá khứ đơn của want / work / find / become / be + câu hỏi, phủ định */
      { id: '3', type: 'fill', cheer: 'Regular verbs add -ed. Irregular verbs … you need to remember! 🧠',
        title: 'Grammar: past simple',
        how: 'Find these verbs in the story about Skookum Jim. Write the past simple form. Then complete the sentences.',
        items: [
          { t: 'want → [[wanted]]', h: 'Động từ có quy tắc: thêm -ed.' },
          { t: 'work → [[worked]]', h: 'Động từ có quy tắc: thêm -ed.' },
          { t: 'find → [[found]]', h: 'Bất quy tắc. Tìm trong câu đầu tiên của bài đọc: “he … it in a place called Rabbit Creek”.' },
          { t: '{{become}} → [[became]]', h: 'Bất quy tắc. Tìm trong câu “… very rich”.' },
          { t: 'be → [[was]] (I / he / she / it)', h: 'be với I / he / she / it.' },
          { t: 'be → [[were]] (you / we / they)', h: 'be với you / we / they (VD: “the boats … full of the food”).' },
          { t: 'Making a question: Where [[did]] the Canadian Skookum Jim find gold?', h: 'Câu hỏi quá khứ đơn: Where + … + chủ ngữ + V nguyên mẫu. find vẫn để nguyên mẫu.' },
          { t: 'Making a negative: But some people [[didn’t go|did not go|didnt go]] (go) only for the gold, they went for the adventure too.', h: 'Phủ định quá khứ đơn: … + V nguyên mẫu (không dùng went).' },
        ] },

      /* Mission 3 – 4.1 Ex 4 (Spelling spot): quá khứ đơn của 10 động từ có quy tắc (sách in 10 = chat; đáp án sách in “opened” là của bản cũ) */
      { id: '4', type: 'fill', cheer: 'Look at the last letters of the verb – then use the spelling rules! ✏️',
        title: 'Spelling: -ed',
        how: 'What is the past simple of these verbs?',
        example: 'ask → [[asked]]',
        items: [
          { t: 'arrive → [[arrived]]', h: 'Động từ tận cùng bằng -e → chỉ thêm -d.' },
          { t: 'stop → [[stopped]]', h: 'Phụ âm + nguyên âm + phụ âm (s-t-o-p) → gấp đôi chữ cuối rồi thêm -ed.' },
          { t: 'help → [[helped]]', h: 'Tận cùng bằng 2 phụ âm (l-p) → chỉ thêm -ed.' },
          { t: 'look → [[looked]]', h: 'Tận cùng bằng 2 nguyên âm + phụ âm (o-o-k) → chỉ thêm -ed.' },
          { t: 'use → [[used]]', h: 'Động từ tận cùng bằng -e → chỉ thêm -d.' },
          { t: 'return → [[returned]]', h: 'Tận cùng bằng 2 phụ âm (r-n) → chỉ thêm -ed.' },
          { t: 'like → [[liked]]', h: 'Động từ tận cùng bằng -e → chỉ thêm -d.' },
          { t: 'play → [[played]]', h: 'Nguyên âm + y (a-y) → giữ y, thêm -ed.' },
          { t: 'study → [[studied]]', h: 'Phụ âm + y (d-y) → đổi y thành i rồi thêm -ed.' },
          { t: 'chat → [[chatted]]', h: 'Phụ âm + nguyên âm + phụ âm (c-h-a-t) → gấp đôi chữ cuối rồi thêm -ed.' },
        ] },

      /* Mission 4 – 4.1 Ex 5: nghe từng động từ, -ed đọc /t/, /d/ hay /ɪd/ (track 1-12 cắt 9 clip audio/w-*.mp3) */
      { id: '5', type: 'choose', cheer: 'Say the word out loud – do you hear an extra syllable? 🗣️',
        title: 'Pronunciation: -ed',
        how: 'These regular verbs are from the story about Skookum Jim. Tap 🔊 and listen. How do you say <b>-ed</b>: /t/, /d/ or /ɪd/?',
        choices: ['/t/', '/d/', '/ɪd/'],
        items: [
          { audio: 'w-worked', t: '<b>worked</b> [[/t/]]', h: 'Nghe lại: -ed không thêm âm tiết, nghe như /t/ (sau âm /k/).' },
          { audio: 'w-wanted', t: '<b>wanted</b> [[/ɪd/]]', h: 'Động từ tận cùng bằng t hoặc d → -ed thêm 1 âm tiết.' },
          { audio: 'w-carried', t: '<b>carried</b> [[/d/]]', h: 'Nghe lại: không thêm âm tiết, âm cuối rung nhẹ.' },
          { audio: 'w-showed', t: '<b>showed</b> [[/d/]]', h: 'Sau nguyên âm, -ed nghe nhẹ, rung cổ họng.' },
          { audio: 'w-decided', t: '<b>decided</b> [[/ɪd/]]', h: 'Động từ tận cùng bằng t hoặc d → -ed thêm 1 âm tiết.' },
          { audio: 'w-picked', t: '<b>picked</b> [[/t/]]', h: 'Nghe lại: -ed không thêm âm tiết, nghe như /t/ (sau âm /k/).' },
          { audio: 'w-travelled', t: '<b>travelled</b> [[/d/]]', h: 'Sau âm /l/, -ed nghe nhẹ, rung cổ họng.' },
          { audio: 'w-needed', t: '<b>needed</b> [[/ɪd/]]', h: 'Động từ tận cùng bằng t hoặc d → -ed thêm 1 âm tiết.' },
          { audio: 'w-stayed', t: '<b>stayed</b> [[/d/]]', h: 'Sau nguyên âm, -ed nghe nhẹ, rung cổ họng.' },
        ] },
    ],
  },
  /* ===== TUẦN 7 – 4.2 A mini-adventure (SB tr.28–29). Cô chọn 17/12: Ex 1, 2, 3, 5 + ô chữ; bỏ Ex 4 (nói theo cặp) và đoạn văn ===== */
  7: {
    code: '4.2', title: 'A mini-adventure', unit: 'Unit 4 · The past',
    newWords: ['coach', 'on time', 'motorway', 'save money', 'reach', 'share', 'practise', 'presents', 'cathedral', 'art gallery', 'half an hour'],
    // Ví dụ trong ô Grammar KHÔNG trùng câu trong bài tập
    grammar: `
      <h4>1. Câu hỏi quá khứ đơn</h4>
      <ul>
        <li>(Wh-) + <b>did</b> + chủ ngữ + V nguyên mẫu? <i>What <b>did</b> she <b>eat</b>? · How long <b>did</b> the film <b>last</b>?</i></li>
        <li>Who … <b>with / to</b>: giới từ đứng cuối câu. <i>Who did you play <b>with</b>?</i></li>
      </ul>
      <h4>2. Trả lời ngắn</h4>
      <ul>
        <li><i>Did Tom call you? – Yes, <b>he did</b>. / No, <b>he didn’t</b>.</i> (Tom → he)</li>
      </ul>
      <h4>3. Lỗi hay gặp</h4>
      <ul>
        <li>Sau <b>did / didn’t</b> luôn là V nguyên mẫu: <i>He didn’t <s>ate</s> → He didn’t <b>eat</b>.</i></li>
        <li>Có <i>yesterday, last …, … ago</i> → động từ ở quá khứ: <i>We <b>watched</b> a film two days ago.</i></li>
      </ul>`,
    ex: [
      /* Mission 1 – 4.2 Ex 1: ghép câu hỏi với động từ. Thêm câu trả lời để mỗi câu chỉ hợp 1 động từ (go / travel đổi chỗ được thì nhận cả hai) */
      { id: '1', type: 'choose', drag: true, once: true, photo: 'w7/bus.jpg', cheer: 'Read the answer first – it tells you the verb! 💡',
        title: 'Grammar: questions about a trip',
        how: 'Complete the questions with the right verbs. Use each verb once.',
        bank: ['buy', 'see', 'go', 'go with', 'stay', 'travel', 'come home', 'feel', 'cost', 'do'],
        items: [
          { t: 'Where did you [[go|travel]]?', a: 'To London.', h: 'Câu trả lời có “To …” → hỏi về nơi đến.' },
          { t: 'Who did you [[go with]]?', a: 'With my parents and my cousin.', h: 'Câu trả lời bắt đầu bằng “With …” → câu hỏi cũng cần with.' },
          { t: 'How did you [[travel|go]]?', a: 'By train.', h: '“By train” là cách đi lại.' },
          { t: 'How long did you [[stay]]?', a: 'Five days, in a small hotel near the river.', h: 'Ở khách sạn 5 ngày → động từ “ở lại”.' },
          { t: 'What did you [[do]] in the evenings?', a: 'We played games and watched films.', h: 'Câu trả lời kể các hoạt động → hỏi “làm gì”.' },
          { t: 'What did you [[see]] at the museum?', a: 'Some very old boats and a dinosaur!', h: 'Ở bảo tàng em nhìn thấy gì?' },
          { t: 'What did you [[buy]]?', a: 'A hat for me and some tea for Grandma.', h: 'Mũ và trà là đồ mang về từ cửa hàng.' },
          { t: 'How much did it [[cost]]?', a: 'About £200.', h: 'Câu trả lời là số tiền.' },
          { t: 'When did you [[come home]]?', a: 'On Sunday evening. I slept in my own bed!', h: 'Được ngủ trên giường của mình → đã về tới đâu?' },
          { t: 'How did you [[feel]] after the trip?', a: 'Tired, but very happy!', h: '“Tired”, “happy” là cảm xúc.' },
        ] },

      /* Mission 2 – 4.2 Ex 2 (Listening Part 5): nghe Melanie, chọn 1 trong 2 (đáp án 5 / 5.30 / £340 / BERRI / boat trip). Track 1-14 cắt từ giây 4,9 */
      { id: '2', type: 'choose', track: '1-14', photo: 'w7/friends.jpg', cheer: 'You will hear both times – which one is when the coach <b>left</b>? ⏰',
        title: 'Listening: a school trip to Paris',
        how: 'Listen to a girl called Melanie talking about a school trip to Paris. Choose the correct answer.',
        items: [
          { t: 'Number of days in Paris: [[5]]', choices: ['2', '5'], h: 'Nghe ngay câu đầu: “our first school trip – … days in Paris”. “Two” là số năm trước.' },
          { t: '{{coach|Coach}} left school at: [[5.30]] a.m.', choices: ['5.00', '5.30'], h: 'Một giờ là lúc xe ĐẾN, một giờ là lúc xe ĐI. Câu hỏi cần giờ xe đi (leave).' },
          { t: 'Cost of trip: [[£340]]', choices: ['£340', '£314'], h: 'Nghe kĩ đuôi số: -ty (forty) hay -teen (fourteen)?' },
          { t: 'Name of hotel in Paris: [[BERRI]]', choices: ['BERRI', 'VERRY'], h: 'Melanie đánh vần tên khách sạn. Nghe chữ cái đầu và chữ cái cuối.' },
          { t: 'Enjoyed [[boat trip]] best.', choices: ['shopping', 'boat trip'], h: 'Nghe câu “I think what I enjoyed most was …”.' },
        ] },

      /* Mission 3 – 4.2 Ex 3: nghe lại, trả lời ngắn (đáp án sách: 2 Yes, she did · 3 Yes, it did · 4 No, they didn’t · 5 No, she didn’t · 6 Yes, she did · 7 No, they didn’t) */
      { id: '3', type: 'fill', wide: true, track: '1-14', cheer: 'Melanie → she · the students → they · the trip → it',
        title: 'Listening: short answers',
        how: 'Listen to Melanie again. Answer with short answers.',
        example: 'Did the students arrive at school late? [[No, they didn’t.]]',
        items: [
          { t: 'Did Melanie like the coach {{journey}}? [[Yes, she did]]', h: 'Nghe Melanie nói chiếc xe thế nào và cả lớp làm gì trên xe. Melanie → she.' },
          { t: 'Did it take eight hours to go from London to Paris? [[Yes, it did]]', h: 'Nghe câu “It only took us … hours”. Chủ ngữ câu hỏi là it.' },
          { t: 'Did they stay at a new hotel? [[No, they didn’t|No, they did not]]', h: 'Nghe Melanie tả khách sạn: “It was very …”. Trả lời với they.' },
          { t: 'Did Melanie speak French all the time? [[No, she didn’t|No, she did not]]', h: 'Đôi khi Melanie không biết từ → nói tiếng gì? Trả lời với she.' },
          { t: 'Did she take lots of photos? [[Yes, she did]]', h: 'Nghe đoạn sau chuyến đi thuyền: “I took …”.' },
          { t: 'Did they arrive back in London late? [[No, they didn’t|No, they did not]]', h: 'Nghe câu cuối: về sớm hay về trễ?' },
        ] },

      /* Mission 4 – 4.2 Ex 5: sửa lỗi quá khứ đơn của thí sinh, 1 câu đúng (câu 8) */
      { id: '5', type: 'fixit', noun: 'sentence', cheer: 'After <b>did</b> and <b>didn’t</b>, the verb never changes! 🔍',
        title: 'Grammar: correct the mistakes',
        how: 'Correct the mistakes that exam candidates made with the past simple. There is <b>one</b> correct sentence.',
        items: [
          { t: 'You didn’t came home at six o’clock.', fix: 'You didn’t come home at six o’clock.|You did not come home at six o’clock.', h: 'Sau didn’t, động từ phải ở dạng nào?' },
          { t: 'Who you went to London with?', fix: 'Who did you go to London with?|Who did you go with to London?', h: 'Câu hỏi quá khứ: Who + … + you + V nguyên mẫu. Thiếu từ nào? Động từ đã về nguyên mẫu chưa?' },
          { t: 'I laught a lot during the game.', fix: 'I laughed a lot during the game.', h: 'laugh là động từ có quy tắc → thêm gì?' },
          { t: 'I dance with Louise last night.', fix: 'I danced with Louise last night.', h: '“last night” là quá khứ. Động từ đã ở quá khứ chưa?' },
          { t: 'I plaied football with my brother on Saturday.', fix: 'I played football with my brother on Saturday.', h: 'Chính tả: nguyên âm + y (a-y) thì có đổi y thành i không?' },
          { t: 'I stay with my friend yesterday.', fix: 'I stayed with my friend yesterday.', h: '“yesterday” là quá khứ. Động từ đã ở quá khứ chưa?' },
          { t: 'I buy it because I love green.', fix: 'I bought it because I love green.|I bought it because I loved green.', h: 'Em đã mua rồi → quá khứ của buy (bất quy tắc).' },
          { t: 'Pablo visited a museum two weeks ago.', fix: '', h: '' },
          { t: 'How much costed the trip?', fix: 'How much did the trip cost?', h: 'Câu hỏi quá khứ: How much + did + chủ ngữ + V nguyên mẫu?' },
          { t: 'Last Monday, the school tell us about the new holiday.', fix: 'Last Monday, the school told us about the new holiday.', h: '“Last Monday” → quá khứ của tell (bất quy tắc).' },
        ] },

      /* Mission 5 – 4.2 Activity: ô chữ 10 động từ quá khứ đơn (ngang: went ate began travelled · dọc: liked had took arrived saw stayed) */
      { id: 'A', type: 'wsq', cheer: 'Only <b>past</b> verbs! Look at the endings: -ed is a good clue. 👀',
        title: 'Word puzzle',
        how: 'Find ten verbs in the past simple. Look ↓ and →. Drag across the letters. The first one has been done for you.',
        grid: ['wentbsdets', 'ldwtatatet', 'iddatkryua', 'ksurojrjky', 'eangokiswe', 'dbtfktvadd', 'puihfcewic', 'begansdrvx', 'ozadpdatui', 'ltravelled'],
        example: { w: 'went', b: 'go' },
        items: [
          { w: 'ate', b: 'eat', h: 'Quá khứ của eat, nằm ngang →' },
          { w: 'began', b: 'begin', h: 'Quá khứ của begin, nằm ngang →' },
          { w: 'travelled', b: 'travel', h: 'Quá khứ của travel, nằm ngang →' },
          { w: 'liked', b: 'like', h: 'Quá khứ của like, nằm dọc ↓' },
          { w: 'had', b: 'have', h: 'Quá khứ của have, nằm dọc ↓' },
          { w: 'took', b: 'take', h: 'Quá khứ của take, nằm dọc ↓' },
          { w: 'arrived', b: 'arrive', h: 'Quá khứ của arrive, nằm dọc ↓' },
          { w: 'saw', b: 'see', h: 'Quá khứ của see, nằm dọc ↓' },
          { w: 'stayed', b: 'stay', h: 'Quá khứ của stay, nằm dọc ↓' },
        ] },
    ],
  },
  /* ===== TUẦN 8 – Units 1–4 Revision (SB tr.30–31) + 2 game ôn tập (Word Scramble & Past Simple Mystery Crossword) + YumiFarm w8 ===== */
  8: {
    code: 'R1–4', title: 'Units 1–4 Revision', unit: 'Units 1–4 · Review & Games',
    newWords: ['celebrate', 'midnight', 'new moon', 'full moon', 'red envelopes', 'sweet rice', 'pocket', 'trainers', 'medicines', 'lucky'],
    grammar: `
      <h4>1. Ôn nhanh Units 1–4</h4>
      <ul>
        <li><b>Hiện tại đơn (thói quen / sự thật):</b> <i>He/She/It + V-s/-es · Do/Does … + V? · don’t / doesn’t + V.</i></li>
        <li><b>Trạng từ tần suất:</b> <i>always, usually, often, never</i> đứng trước động từ thường; riêng <b>Sometimes</b> có thể đứng đầu câu.</li>
        <li><b>some / any · much / many:</b> <b>some</b> trong câu khẳng định và lời mời/xin (<i>Can I have some tea?</i>); <b>any</b> trong phủ định và câu hỏi. <b>much</b> + không đếm được, <b>many</b> + đếm được số nhiều.</li>
        <li><b>a pair of …:</b> một đôi → tính là số ít: <i>How much <b>is</b> that pair of jeans?</i></li>
      </ul>
      <h4>2. Quá khứ đơn (đã xong trong quá khứ)</h4>
      <ul>
        <li><b>did / didn’t + V nguyên mẫu:</b> <i>They didn’t <b>buy</b> a hat. · Did he <b>write</b> a letter?</i></li>
        <li><b>be quá khứ:</b> <i>I/He/She/It <b>was</b> · You/We/They <b>were</b>.</i></li>
        <li><b>Giới từ thời gian:</b> <b>at</b> + giờ (<i>at 7 o’clock</i>) · <b>on</b> + ngày/thứ · <b>in</b> + tháng/năm.</li>
      </ul>`,
    ex: [
      /* Mission 1 – Rev Ex 2 (p.30): Odd one out (7 items + Example 0) */
      { id: '2', type: 'choose', cheer: 'Look for the 3 words that belong to the same group! 🎯',
        title: 'Game: odd one out',
        how: 'Choose the word that is different from the other three.',
        example: { t: 'sad · happy · pleased · [[green]]' },
        items: [
          { t: '[[small]]', choices: ['nice', 'small', 'boring', 'funny'], h: 'Ba từ kia là nhận xét về tính cách/cảm nhận; từ nào nói về kích thước?' },
          { t: '[[friend]]', choices: ['interesting', 'popular', 'friend', 'strong'], h: 'Ba từ kia đều là tính từ; từ nào là danh từ chỉ người?' },
          { t: '[[house]]', choices: ['shop', 'store', 'house', 'market'], h: 'Ba từ kia là nơi mua sắm; từ nào là nơi để ở?' },
          { t: '[[coffee]]', choices: ['fish', 'meat', 'coffee', 'biscuits'], h: 'Ba từ kia là đồ ăn; từ nào là đồ uống?' },
          { t: '[[onion]]', choices: ['onion', 'orange', 'apple', 'bananas'], h: 'Ba từ kia là trái cây; từ nào là rau củ?' },
          { t: '[[chemist]]', choices: ['river', 'chemist', 'mountain', 'forest'], h: 'Ba từ kia là cảnh thiên nhiên; từ nào là cửa hàng?' },
          { t: '[[clothes]]', choices: ['shampoo', 'clothes', 'make-up', 'soap'], h: 'Ba từ kia là đồ dùng phòng tắm / hiệu thuốc; từ nào là đồ mặc?' },
        ] },

      /* Mission 2 – Rev Ex 3 (p.30): Food & drink anagram scramble game (11 items + Example 0) */
      { id: '3', type: 'cells', cheer: 'Count the letters and say the food word out loud! 🍕',
        title: 'Game: food & drink scramble',
        how: 'Put the letters in the right order to spell things you can eat and drink.',
        example: { q: 'o m t t o a', key: 'tomato' },
        items: [
          { q: 'c k a n s', pat: '_____', key: 'snack', h: 'Bữa ăn nhẹ (5 chữ cái, bắt đầu bằng S).' },
          { q: 't e a m', pat: '____', key: 'meat', h: 'Thịt (4 chữ cái, bắt đầu bằng M).' },
          { q: 'k l m i', pat: '____', key: 'milk', h: 'Sữa (4 chữ cái, bắt đầu bằng M).' },
          { q: 'c e j i u', pat: '_____', key: 'juice', h: 'Nước ép trái cây (5 chữ cái, bắt đầu bằng J).' },
          { q: 'p e g a r', pat: '_____', key: 'grape', h: 'Quả nho (5 chữ cái, bắt đầu bằng G).' },
          { q: 's h f i', pat: '____', key: 'fish', h: 'Cá (4 chữ cái, bắt đầu bằng F).' },
          { q: 'r r c t a o', pat: '______', key: 'carrot', h: 'Củ cà rốt (6 chữ cái, bắt đầu bằng C).' },
          { q: 'r b g r e u', pat: '______', key: 'burger', h: 'Bánh mì kẹp thịt (6 chữ cái, bắt đầu bằng B).' },
          { q: 'o c o h l t a c e', pat: '_________', key: 'chocolate', h: 'Sô-cô-la (9 chữ cái, bắt đầu bằng C).' },
          { q: 'o t p a o t', pat: '______', key: 'potato', h: 'Củ khoai tây (6 chữ cái, bắt đầu bằng P).' },
          { q: 'n c e k h i c', pat: '_______', key: 'chicken', h: 'Thịt gà (7 chữ cái, bắt đầu bằng C).' },
        ] },

      /* Mission 3 – Rev Ex 4 (p.30): Cambridge KET Writing Part 6 (5 shops) */
      { id: '4', type: 'cells', cheer: 'First letter is given – count the squares carefully! 🛍️',
        title: 'Writing: where can you buy it?',
        how: 'Read the descriptions of places where you can buy things. Write the word, one letter in each square.',
        items: [
          { q: 'People can buy fruit and vegetables here.', pat: 'm_____', key: 'market', h: 'Chợ (6 chữ cái, bắt đầu bằng M).' },
          { q: 'This shop sells clothes, shoes, toys and lots of other things.', pat: 'd_________ s____', key: 'department store', h: 'Cửa hàng bách hoá (2 từ: 10 chữ + 5 chữ).' },
          { q: 'This shop sells {{medicines}}.', pat: 'c______', key: 'chemist', h: 'Hiệu thuốc (7 chữ cái, bắt đầu bằng C).' },
          { q: 'If you go here, you can buy most things.', pat: 's__________', key: 'supermarket', h: 'Siêu thị (11 chữ cái, bắt đầu bằng S).' },
          { q: 'You can buy {{trainers}} here.', pat: 's_____ s___', key: 'sports shop', h: 'Cửa hàng đồ thể thao (2 từ: 6 chữ + 4 chữ).' },
        ] },

      /* Mission 4 – Rev Ex 5 (p.30): Mixed grammar Units 1–4 (10 items) */
      { id: '5', type: 'choose', cheer: 'Check the time word and whether the noun is countable! 🧠',
        title: 'Grammar: Units 1–4 quick check',
        how: 'Choose the correct word to complete each sentence.',
        items: [
          { t: 'Can I have [[some]] cake, please?', choices: ['any', 'some'], h: 'Câu nhờ/xin lịch sự (“Can I have … please?”) dùng some.' },
          { t: 'How [[much]] money do you have in your {{pocket}}?', choices: ['much', 'many'], h: 'money là danh từ không đếm được.' },
          { t: 'How much [[is]] the pair of blue {{trainers}}?', choices: ['is', 'are'], h: '“the pair” (một đôi) là số ít!' },
          { t: 'I haven’t got [[any]] food.', choices: ['any', 'some'], h: 'Câu phủ định (haven’t got) dùng any.' },
          { t: '[[Does]] he like eating at restaurants?', choices: ['Does', 'Do'], h: 'Chủ ngữ “he” đi với trợ động từ nào ở hiện tại đơn?' },
          { t: '[[Sometimes]] I go to a party on New Year’s Eve.', choices: ['Sometimes', 'Always'], h: 'Chỉ có “Sometimes” được đứng ở đầu câu.' },
          { t: 'Lisa [[doesn’t]] make a special cake for her birthday.', choices: ['doesn’t', 'don’t'], h: 'Lisa = she → trợ động từ phủ định nào?' },
          { t: 'I didn’t [[go]] shopping at the weekend.', choices: ['went', 'go'], h: 'Sau didn’t, động từ luôn ở dạng nguyên mẫu.' },
          { t: '[[Did]] Skookum Jim find gold?', choices: ['Did', 'Have'], h: 'Câu hỏi quá khứ đơn với động từ thường “find” dùng Did.' },
          { t: 'When did he [[return]] to Rabbit Creek?', choices: ['return', 'returned'], h: 'Đã có “did” trong câu hỏi → động từ giữ nguyên mẫu.' },
        ] },

      /* Mission 5 – Rev Ex 6 (p.31): Reading & Grammar – Chinese New Year (10 items + dragon photo) */
      { id: '6', type: 'choose', para: true, photo: 'w8/cny.jpg', cheer: 'This article describes a yearly tradition – present simple! 🐉',
        title: 'Reading: Chinese New Year',
        how: 'Read this article about Chinese New Year and choose the correct word for 1–10.',
        items: [
          { t: 'Chinese New Year [[starts]] with the {{new moon}} on the first day of the New Year and ends on the {{full moon}} 15 days later.', choices: ['starts', 'start'], h: 'Chinese New Year = it → động từ hiện tại đơn thêm -s.' },
          { t: 'Chinese New Year is on [[a]] different date each year. New Year’s Eve and New Year’s Day are when families {{celebrate}} together.', choices: ['a', 'the'], h: 'Mỗi năm một ngày khác nhau (chưa xác định) → mạo từ a.' },
          { p: true, t: 'People [[make]] large amounts of food', choices: ['make', 'makes'], h: 'People là danh từ số nhiều → động từ giữ nguyên.' },
          { t: 'for [[their]] family and friends.', choices: ['his', 'their'], h: 'People (họ) → tính từ sở hữu “của họ”.' },
          { t: 'On New Year’s Day they [[eat]] a {{dish}} of vegetables, called jai. Other foods include a whole fish, chicken and noodles.', choices: ['ate', 'eat'], h: 'Tập tục hằng năm → hiện tại đơn.' },
          { t: 'For [[some]] people in South China the favourite dish is {{sweet rice}}.', choices: ['some', 'any'], h: 'Câu khẳng định → dùng some.' },
          { p: true, t: 'People clean their houses before New Year’s Day. On New Year’s Eve there are {{fireworks}} and [[at]] {{midnight}} everyone opens every door and window in their house to say goodbye to the old year.', choices: ['at', 'on'], h: 'Cụm cố định: at midnight (vào lúc nửa đêm).' },
          { t: '[[Many]] people', choices: ['Many', 'Much'], h: 'people là danh từ đếm được số nhiều → dùng Many.' },
          { t: '[[wear]] red clothes at New Year because it', choices: ['wear', 'wearing'], h: 'Thiếu động từ chính chia ở hiện tại đơn theo chủ ngữ “Many people”.' },
          { t: '[[is]] {{lucky}}. Children receive little {{red envelopes}} with money inside.', choices: ['is', 'has'], h: 'Trước tính từ “lucky” dùng động từ to be.' },
        ] },

      /* Mission 6 – Rev Ex 7 (p.31) turned into a Mystery Crossword Game! Vertical yellow word = AWESOME KID */
      { id: '7', type: 'xword', cheer: 'Irregular verbs never take <b>-ed</b>! ✋',
        title: 'Game: past simple mystery crossword',
        how: 'Write the past simple of these irregular verbs. One letter in each square.',
        rows: [
          { q: 'come →',   pat: '____',   y: 1, key: 'came',   h: 'Quá khứ của come (đổi o thành a).' },
          { q: 'know →',   pat: '____',   y: 3, key: 'knew',   h: 'Quá khứ của know (đổi o thành e).' },
          { q: 'leave →',  pat: '____',   y: 1, key: 'left',   h: 'Quá khứ của leave (4 chữ cái, bắt đầu bằng L).' },
          { q: 'sell →',   pat: '____',   y: 0, key: 'sold',   h: 'Quá khứ của sell (vần với told).' },
          { q: 'find →',   pat: '_____',  y: 1, key: 'found',  h: 'Quá khứ của find (5 chữ cái, bắt đầu bằng F).' },
          { q: 'become →', pat: '______', y: 4, key: 'became', h: 'Quá khứ của become (giống come → came).' },
          { q: 'go →',     pat: '____',   y: 1, key: 'went',   h: 'Quá khứ của go (4 chữ cái, bắt đầu bằng W).' },
          { q: 'take →',   pat: '____',   y: 3, key: 'took',   h: 'Quá khứ của take (4 chữ cái, có hai chữ o).' },
          { q: 'build →',  pat: '_____',  y: 2, key: 'built',  h: 'Quá khứ của build (đổi d thành t).' },
          { q: 'tell →',   pat: '____',   y: 3, key: 'told',   h: 'Quá khứ của tell (vần với sold).' },
        ],
        secret: { how: 'Read the yellow squares from top to bottom! What is the 2-word secret message?', key: 'awesome kid', show: 'AWESOME KID', h: 'Đọc từ trên xuống theo cột màu vàng (2 từ: 7 chữ + 3 chữ).' } },

      /* Mission 7 – Rev Ex 8 (p.31): hội thoại Jenny–Sam, chia động từ (đáp án sách: 1 are (ví dụ) 2 am/'m 3 telephoned 4 were 5 needed 6 went 7 Did you get
         8 do you think 9 'm/am not 10 like 11 Are 12 are/'re 13 looked 14 took 15 saw 16 were 17 Were 18 look 19 got 20 were).
         Lượt lời nhiều chỗ trống → mỗi chỗ trống 1 dòng (who: '' = cùng người nói). Nhận thêm 18 looked, 20 are/'re (đều đúng ngữ pháp). Thêm 19/12 (cô duyệt tự động). */
      { id: '8', type: 'fill', wide: true, cheer: 'Look for <b>yesterday</b> and <b>now</b> – past or present? ⏰',
        title: 'Grammar: Jenny’s new shoes',
        how: 'Read the conversation. Put the verbs into the correct tense.',
        example: 'Jenny: Hi Sam! How [[are]] (be) you?',
        items: [
          { who: 'Sam', t: 'I [[am|’m]] (be) fine, thanks, Jenny.', h: 'Chủ ngữ I, nói về bây giờ.' },
          { who: '', t: 'I [[telephoned]] (telephone) you yesterday.', h: 'Có “yesterday” → quá khứ, động từ có quy tắc.' },
          { who: '', t: 'Where [[were]] (be) you?', h: 'Hỏi về hôm qua; chủ ngữ you → be quá khứ là gì?' },
          { who: 'Jenny', t: 'I [[needed]] (need) some new shoes', h: 'Jenny kể chuyện hôm qua → quá khứ.' },
          { who: '', t: 'so I [[went]] (go) shopping in town.', h: 'go là động từ bất quy tắc.' },
          { who: 'Sam', t: '[[Did you get]] (you / get) any?', h: 'Câu hỏi quá khứ: trợ động từ + you + V nguyên mẫu.' },
          { who: 'Jenny', t: 'Yes, look. What [[do you think]] (you / think) of them?', h: 'Hỏi ý kiến bây giờ → câu hỏi hiện tại đơn.' },
          { who: 'Sam', t: 'Oh, I [[’m not|am not]] (not be) sure', h: 'Bây giờ; I + be phủ định.' },
          { who: '', t: 'that I [[like]] (like) the colour.', h: 'Sở thích bây giờ, chủ ngữ I.' },
          { who: '', t: '[[Are]] (be) they blue?', h: 'Câu hỏi về màu bây giờ, chủ ngữ they.' },
          { who: 'Jenny', t: 'No, they [[are|’re]] (be) green!', h: 'Màu thật của đôi giày bây giờ.' },
          { who: '', t: 'They [[looked]] (look) blue inside the shop,', h: 'Lúc ở trong cửa hàng (đã qua) → quá khứ.' },
          { who: '', t: 'but when I [[took]] (take) them outside the shop', h: 'take là động từ bất quy tắc.' },
          { who: '', t: 'I [[saw]] (see) that they', h: 'see là động từ bất quy tắc.' },
          { who: '', t: '[[were]] (be) green.', h: 'Kể lại lúc đó → be quá khứ, chủ ngữ they.' },
          { who: 'Sam', t: '[[Were|Are]] (be) they expensive?', h: 'Hỏi về lúc mua (đã qua), chủ ngữ they.' },
          { who: '', t: 'They [[look|looked]] (look) very expensive to me.', h: 'Sam đang nhìn đôi giày bây giờ.' },
          { who: 'Jenny', t: 'No, I [[got]] (get) them {{in the sale}}.', h: 'get là động từ bất quy tắc.' },
          { who: 'Sam', t: 'You [[were|are|’re]] (be) lucky!', h: 'Chủ ngữ you; Jenny đã may mắn khi mua.' },
        ] },
    ],
  },
};

// Tuần đang mở = số lớn nhất giữa OPEN_WEEK_SET và các mục OPEN_DATES đã tới ngày (giờ VN) + đã có bài
// Tài khoản tester (thedukeofgamers) luôn thấy MỌI tuần đã có bài, kể cả tuần chưa tới ngày mở. Học sinh khác không đổi.
const TESTERS_OPEN_ALL = ['thedukeofgamers'];
const IS_TESTER = (() => { try { return ['yumi-auth-ket', 'yumi-auth'].some(k => { const a = JSON.parse(localStorage.getItem(k) || 'null'); return !!(a && a.me && TESTERS_OPEN_ALL.includes(String(a.me.user || '').toLowerCase())); }); } catch (e) { return false; } })();
const OPEN_WEEK = IS_TESTER ? Math.max(OPEN_WEEK_SET, ...Object.keys(LESSONS).map(Number).filter(n => n > 0)) : Object.keys(OPEN_DATES).reduce((w, k) => (+k > w && LESSONS[k] && Date.parse(OPEN_DATES[k] + 'T00:00:00+07:00') <= Date.now() ? +k : w), OPEN_WEEK_SET);
