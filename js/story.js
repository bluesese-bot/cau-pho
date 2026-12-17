/* CẦU PHỐ — cốt truyện "Mùa hè cuối cùng của ngõ Gạch". */
(function (root) {
'use strict';
// Mỗi dòng: [người nói, cảm xúc, lời thoại]. Người nói '' = lời dẫn truyện.
const CHAPTERS = [
  {
    id: 1, title: 'Sân gạch cuối ngõ', place: 'Ngõ Gạch, phố cổ', arena: 'ngo',
    blurb: 'Sân gạch của ông Bảy sắp bị phá. Minh phải tìm đồng đội.',
    intro: [
      ['', '', 'Hà Nội, tháng Sáu. Cuối con ngõ Gạch có một khoảnh sân lát gạch đỏ, cái lưới vá chằng vá đụp và một ông già ngày nào cũng ngồi quạt nan bên ấm trà.'],
      ['bay', 'idle', 'Minh! Lại đây ông bảo. Hôm nay có người của Tập đoàn Ánh Kim đến dán giấy.'],
      ['minh', 'idle', 'Giấy gì hả ông?'],
      ['bay', 'sad', 'Giấy giải toả. Cuối hè này họ san sân, xây toà nhà. Bốn mươi năm ông đá cầu ở đây, giờ còn đúng một mùa hè.'],
      ['minh', 'angry', 'Không được! Cả ngõ lớn lên ở sân này mà!'],
      ['bay', 'focus', 'Còn một cửa. Phường hứa: đội nào của phố cổ vô địch Cúp Phố Hà Nội thì sân được giữ lại làm sân thể thao cộng đồng.'],
      ['bay', 'idle', 'Nhưng ngõ Gạch đã chín năm không có đội. Cháu muốn thử thì đi tìm đồng đội trước đã.'],
      ['tung', 'angry', 'Ê, thằng nhóc! Sân này từ nay của bọn Hàng Đồng. Ông già bán rồi còn gì.'],
      ['minh', 'focus', 'Chưa ai bán cả. Muốn lấy sân thì thắng tôi một trận đã.'],
      ['tung', 'happy', 'Haha, được! Đến 7 điểm. Thua thì cút về nhà.'],
      ['bay', 'idle', 'Nhớ lời ông: A/D chạy, W nhảy, J đá. Giữ phím về phía lưới khi đá để đưa cầu sâu, giữ phím lùi lại để tâng cầu lên. Đầy thanh vàng thì bấm K tung tuyệt chiêu. Cầu rơi xa quá thì bấm Shift hoặc gõ đúp phím chạy để lướt tới.'],
    ],
    match: { mode: '1v1', me: ['minh'], foe: ['tung'], diff: 0, target: 7 },
    win: [
      ['tung', 'sad', 'Cái... cái quái gì vậy. Cú đá kia ai dạy mày?'],
      ['minh', 'happy', 'Ông Bảy. Mà cậu đá mạnh thật đấy, chỉ hơi chậm chân thôi.'],
      ['tung', 'idle', 'Hừ. Nhà tao ở Hàng Đồng, bố tao gõ đồng cả ngày nên tao chỉ biết dùng sức.'],
      ['tung', 'focus', '...Đội của mày thiếu người đúng không? Tao vào. Nhưng không phải vì mày, vì tao chưa chịu thua.'],
      ['bay', 'happy', 'Tốt. Hai đứa rồi. Giải đá đôi cần thêm người dự bị, mà ông nghe nói ở chợ Long Biên có con bé chạy nhanh như chim én.'],
    ],
    lose: [['tung', 'happy', 'Về nhà đi nhóc! Haha!'], ['bay', 'idle', 'Đứng dậy. Đá cầu là phải biết chờ cầu rơi, đừng đá vội. Thử lại.']],
  },
  {
    id: 2, title: 'Chim én bãi giữa', place: 'Bãi giữa sông Hồng', arena: 'cho',
    blurb: 'Lan, cô bé bán hoa ở chợ Long Biên, không tin ai cả.',
    intro: [
      ['', '', 'Bãi giữa sông Hồng, nơi chợ hoa đêm vừa tan. Dưới chân cầu sắt có một sân cát và một cô bé đang tâng cầu một mình, cả trăm cái không rơi.'],
      ['minh', 'idle', 'Bạn là Lan à? Bọn mình đang lập đội cho Cúp Phố...'],
      ['lan', 'idle', 'Không. Mình phải phụ mẹ bán hoa. Với lại mấy đội phố cổ toàn con trai, chẳng ai chuyền cho con gái cả.'],
      ['tung', 'angry', 'Ai bảo thế? Tao chuyền cho bất kỳ ai đá hay!'],
      ['lan', 'focus', 'Thế à? Thắng mình đi rồi nói chuyện. Mình đá nhanh lắm đấy.'],
      ['bay', 'idle', '(Tin nhắn của ông Bảy) Con bé này nhanh, cầu của nó lượn như én. Đừng đuổi theo cầu, hãy đoán chỗ nó rơi.'],
    ],
    match: { mode: '1v1', me: ['minh'], foe: ['lan'], diff: 1, target: 9 },
    win: [
      ['lan', 'happy', 'Cậu... đỡ được cả cú Én Liệng của mình. Lâu lắm rồi mới có người làm được.'],
      ['minh', 'happy', 'Vào đội đi. Bọn mình cần người chạy nhanh hơn Tùng. Nghĩa là cần bất kỳ ai.'],
      ['tung', 'angry', 'Này!!'],
      ['lan', 'idle', 'Được. Nhưng tối thứ Bảy mình phải về phụ mẹ, mấy cậu phải xin mẹ mình đấy.'],
      ['', '', 'Đội ngõ Gạch chính thức đăng ký giải. Đối thủ vòng bảng: Hổ Long Biên, nhà vô địch hai năm liền.'],
    ],
    lose: [['lan', 'idle', 'Chậm quá. Muốn đá với mình thì về tập thêm đi.'], ['minh', 'focus', 'Một trận nữa!']],
  },
  {
    id: 3, title: 'Hổ Long Biên', place: 'Bãi giữa sông Hồng', arena: 'cho',
    blurb: 'Trận đôi đầu tiên. Đối thủ: hai anh em nhà vô địch.',
    intro: [
      ['', '', 'Vòng bảng Cúp Phố. Khán giả kéo ra bãi giữa kín cả dải đất ven sông.'],
      ['hung', 'happy', 'Ồ, ngõ Gạch à? Tưởng đội đó giải tán từ đời ông nội tụi mày rồi.'],
      ['hai', 'idle', 'Anh Hùng, nghe nói ông già của tụi nó từng là tuyển thủ quốc gia đấy.'],
      ['hung', 'angry', 'Thì sao? Giờ ông ta chỉ ngồi uống trà. Hổ thì không sợ mèo con.'],
      ['lan', 'focus', 'Minh, mình lo phía sau. Cậu đứng gần lưới, thấy cầu cao thì nhảy lên đập.'],
      ['bay', 'idle', 'Đá đôi thì ba chạm là của cả đội. Một người tâng lên (giữ phím lùi khi đá), người kia nhảy đập. Đừng tranh nhau.'],
    ],
    match: { mode: '2v2', me: ['minh', 'lan'], foe: ['hung', 'hai'], diff: 1, target: 11 },
    win: [
      ['hung', 'sad', 'Thua... thua một đội vừa thành lập tháng trước.'],
      ['hai', 'idle', 'Anh ơi, cái cú tâng của con bé kia chuẩn quá. Mình chưa thấy ai chuyền như thế.'],
      ['hung', 'focus', 'Ngõ Gạch. Nhớ đấy. Vào tới chung kết mà thua Ánh Kim thì bọn tao không tha đâu.'],
      ['minh', 'idle', 'Ánh Kim? Cũng là cái tên trên giấy giải toả...'],
      ['hung', 'idle', 'Đội của con trai ông chủ tập đoàn. Thằng Khải. Nó mua cả huấn luyện viên từ Thái Lan về đấy.'],
    ],
    lose: [['hung', 'happy', 'Về mà uống trà với ông già đi!'], ['lan', 'focus', 'Bọn mình tranh cầu với nhau nhiều quá. Phân vai rõ ràng rồi đá lại.']],
  },
  {
    id: 4, title: 'Bài học của ông Bảy', place: 'Ngõ Gạch, đêm mưa', arena: 'ngo',
    blurb: 'Ông Bảy ngã bệnh. Ông muốn truyền cho Minh cú đá cuối cùng.',
    intro: [
      ['', '', 'Một tuần trước tứ kết, ông Bảy lên cơn ho, phải nằm viện ba ngày. Ông về tới ngõ là đòi ra sân ngay.'],
      ['minh', 'sad', 'Ông ơi, bác sĩ bảo ông phải nghỉ...'],
      ['bay', 'idle', 'Nghỉ thì để sau. Năm 1986 ông đá chung kết toàn quốc với một cái chân trật khớp. Ông biết lúc nào nên nghỉ.'],
      ['bay', 'focus', 'Cháu có sức, có chân. Cái cháu thiếu là mắt. Hôm nay đá với ông. Thắng được ông thì ông dạy Thiên Lý Cầu.'],
      ['tung', 'idle', '(Thì thầm) Ông ấy già rồi mà, Minh cứ đá nhẹ thôi...'],
      ['bay', 'happy', 'Thằng Tùng nói gì ông nghe hết. Minh, đá hết sức. Ông không cần ai nương tay.'],
    ],
    match: { mode: '1v1', me: ['minh'], foe: ['bay'], diff: 2, target: 9 },
    win: [
      ['bay', 'happy', 'Hà... hà. Được rồi. Cháu thấy chưa? Cầu không đi nhanh nhất, cầu đi chỗ người ta không đứng.'],
      ['bay', 'idle', 'Cú cuối cùng ông dạy cháu không phải là đá. Là nhìn. Trước khi chạm cầu, hãy nhìn khoảng trống.'],
      ['minh', 'sad', 'Ông ơi... ông sẽ xem cháu đá chung kết chứ?'],
      ['bay', 'happy', 'Ông sẽ ngồi hàng ghế đầu, mang theo ấm trà. Đi ngủ đi. Mai tứ kết rồi.'],
    ],
    lose: [['bay', 'idle', 'Cháu đuổi theo cầu. Đừng đuổi theo cầu, hãy đứng đúng chỗ cầu sẽ rơi.'], ['minh', 'focus', 'Cháu thử lại!']],
  },
  {
    id: 5, title: 'Gió Hồ Tây', place: 'Bờ Hồ Tây, đêm', arena: 'ho',
    blurb: 'Bán kết dưới đèn đêm, gió hồ thổi lệch mọi đường cầu.',
    intro: [
      ['', '', 'Bán kết diễn ra trên bờ Hồ Tây. Gió đêm thổi từ hồ vào, cầu bay lệch hẳn sang một bên.'],
      ['quynh', 'idle', 'Các cậu là đội đã thắng Hổ Long Biên à? Trông chẳng giống lắm.'],
      ['vy', 'happy', 'Chị Quỳnh, đừng doạ người ta. Bọn mình là Rồng Tây Hồ. Bọn mình tập trong gió từ năm lớp ba rồi.'],
      ['tung', 'focus', 'Lan bị sốt, hôm nay tao đá cặp với mày, Minh. Tao lo lưới, mày lo cuối sân.'],
      ['minh', 'idle', 'Gió đẩy cầu đấy. Đỡ thì lùi lại nửa bước, đập thì đón trước.'],
      ['quynh', 'focus', 'Phượng Lửa của tôi chưa ai đỡ được bằng đầu đâu. Cẩn thận kẻo bỏng.'],
    ],
    match: { mode: '2v2', me: ['minh', 'tung'], foe: ['quynh', 'vy'], diff: 2, target: 11, wind: -60 },
    win: [
      ['quynh', 'sad', 'Bọn mình thua... trên sân nhà, trong gió nhà.'],
      ['vy', 'idle', 'Chị ơi, không sao. Năm sau mình rủ họ đá giao hữu.'],
      ['quynh', 'focus', 'Ngõ Gạch. Chung kết các cậu gặp Ánh Kim. Khải không đá bẩn đâu, cậu ấy chỉ... không biết thua là gì.'],
      ['', '', 'Đêm đó có tin nhắn lạ gửi cho Minh: "Bỏ chung kết đi. Bố tôi sẽ đền bù cho ông già gấp đôi. — K."'],
      ['minh', 'angry', 'Gấp đôi hay gấp trăm thì sân vẫn không phải để bán.'],
    ],
    lose: [['vy', 'happy', 'Gió hồ không thương ai đâu!'], ['tung', 'angry', 'Lần này tao nhảy cao hơn. Đá lại!']],
  },
  {
    id: 6, title: 'Chung kết Cúp Phố', place: 'Nhà thi đấu Cúp Phố', arena: 'svd',
    blurb: 'Ngõ Gạch đấu Ánh Kim. Trận đấu quyết định số phận sân gạch.',
    intro: [
      ['', '', 'Chung kết Cúp Phố Hà Nội. Nhà thi đấu kín chỗ. Ở hàng ghế đầu có một ông già với ấm trà và cái quạt nan.'],
      ['khai', 'idle', 'Tôi đã gửi tin nhắn rồi mà. Sao không nhận tiền?'],
      ['minh', 'focus', 'Vì sân gạch không phải của ông Bảy. Là của cả ngõ. Của tất cả những đứa trẻ sẽ lớn lên ở đó.'],
      ['khai', 'sad', '...Hồi bé tôi cũng có một cái sân như thế ở quê. Bố tôi bán nó để mở công ty đầu tiên.'],
      ['khai', 'angry', 'Từ hôm đó tôi học được một điều: thứ gì không thắng được thì sẽ mất. Nên tôi chưa bao giờ thua.'],
      ['duc', 'idle', 'Khải, đừng nói nữa. Đá đi.'],
      ['lan', 'happy', 'Mình khỏi sốt rồi! Minh, hôm nay chọn ai đá cặp cũng được, cả đội ở đây hết!'],
      ['bay', 'happy', 'Minh. Nhìn khoảng trống.'],
    ],
    match: { mode: '2v2', me: ['minh', 'lan'], foe: ['khai', 'duc'], diff: 3, target: 15, pickMate: ['lan', 'tung'] },
    win: [
      ['', '', 'Tiếng còi kết thúc vang lên. Cả nhà thi đấu đứng dậy. Ở hàng ghế đầu, ông Bảy rót trà vào cái chén cuối cùng và giơ lên.'],
      ['khai', 'sad', 'Tôi thua rồi.'],
      ['minh', 'idle', 'Cậu đá hay lắm. Cú Rồng Ảo Ảnh đó bọn mình đoán sai suốt trận.'],
      ['khai', 'idle', '...Sân của các cậu. Tôi sẽ nói với bố. Nếu ông ấy không nghe, tôi sẽ ra ngõ Gạch đá cầu mỗi chiều, xem ai dám san.'],
      ['bay', 'happy', 'Thế thì phải đem theo ấm trà. Ở ngõ Gạch, đá xong là phải ngồi uống trà.'],
      ['', '', 'Mùa hè năm ấy, sân gạch cuối ngõ được giữ lại. Người ta treo một tấm biển nhỏ cạnh lưới: "Sân cầu ngõ Gạch, nơi không ai phải đá một mình."'],
      ['', '', 'HẾT. Cảm ơn bạn đã chơi CẦU PHỐ. Các nhân vật đã mở khoá ở chế độ Đấu nhanh và Trực tuyến.'],
    ],
    lose: [['khai', 'idle', 'Thấy chưa. Thứ gì không thắng được thì sẽ mất.'], ['bay', 'focus', 'Chưa hết đâu. Minh, đứng dậy. Nhìn khoảng trống.']],
  },
];
// mở khoá nhân vật theo chương đã thắng
const UNLOCK = { 1: ['tung'], 2: ['lan'], 3: ['hung', 'hai'], 4: ['bay'], 5: ['quynh', 'vy'], 6: ['khai', 'duc'] };
const BASE = ['minh'];
root.STORY = { CHAPTERS, UNLOCK, BASE };
})(window);
