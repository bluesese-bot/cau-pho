# CẦU PHỐ — Mùa hè ngõ Gạch

Trò chơi đá cầu đường phố 2D, chơi một mình, hai người một máy hoặc trực tuyến tối đa 4 người.

**Chơi ngay:** https://bluesese-bot.github.io/cau-pho/ · Trailer: https://bluesese-bot.github.io/cau-pho/trailer/ · **Bản thử 3D:** https://bluesese-bot.github.io/cau-pho/3d/

> Bản trên GitHub Pages chơi được Cốt truyện, Đấu nhanh và 2 người một máy. Chế độ Trực tuyến cần chạy `node server.js` trên một máy chủ Node.

## Chạy trò chơi

Cần Node.js 16 trở lên. Không phải cài thêm gói nào.

```
cd cau-pho
node server.js
```

Mở trình duyệt tại `http://localhost:8080`. Người cùng mạng LAN vào bằng địa chỉ mà máy chủ in ra, ví dụ `http://192.168.1.10:8080`.

Đổi cổng: `PORT=3000 node server.js` (Windows PowerShell: `$env:PORT=3000; node server.js`).

Mở thẳng `index.html` thì vẫn chơi được Cốt truyện, Đấu nhanh và 2 người một máy. Riêng Trực tuyến cần máy chủ.

## Đưa lên Internet

`server.js` vừa phục vụ trang web vừa chạy WebSocket tại `/ws` trên cùng một cổng, nên có thể triển khai lên bất kỳ dịch vụ chạy Node nào (Render, Railway, Fly.io, VPS…):

- Lệnh khởi động: `npm start`
- Cổng: dịch vụ tự đặt biến `PORT`
- Dùng HTTPS thì trò chơi tự kết nối bằng `wss://`

## Điều khiển

| | Một người | Người chơi 1 (2 người) | Người chơi 2 |
|---|---|---|---|
| Chạy | A D / ← → | A D | ← → |
| Nhảy | W / ↑ | W | ↑ |
| Đá | J / Space | F | . hoặc Num1 |
| Tuyệt chiêu | K | G | / hoặc Num2 |

Tay cầm: cần trái chạy, A nhảy, X/B đá, Y/RB tuyệt chiêu, Start tạm dừng. Điện thoại có nút cảm ứng.

## Cấu trúc

- `js/sim.js`: lõi mô phỏng vật lý, luật và AI, dùng chung cho trình duyệt và máy chủ
- `js/art.js`: toàn bộ hình ảnh vẽ bằng mã (4 sân, 10 nhân vật, hiệu ứng)
- `js/audio.js`: âm thanh và nhạc tổng hợp bằng WebAudio
- `js/story.js`: cốt truyện 6 chương
- `js/game.js`: vòng lặp, giao diện, chế độ chơi, kết nối mạng
- `server.js`: máy chủ HTTP + WebSocket, mô phỏng trận đấu phía máy chủ ở 60 Hz, gửi trạng thái 30 lần/giây

Máy chủ giữ quyền quyết định (server-authoritative): người chơi chỉ gửi phím bấm, nên không thể gian lận điểm số.

## Trailer

- Video thành phẩm: `trailer/cau-pho-trailer.mp4` (60 giây, 1280×720, 30 khung/giây, H.264 + AAC)
- Trang dựng trailer: chạy `node server.js` rồi mở `http://localhost:8080/trailer/`
  - **Xem trailer**: phát trực tiếp kèm âm thanh
  - **Xuất MP4**: kết xuất lại từng khung hình (khoảng 1 phút) rồi hiện nút tải video
- Trailer dùng chính lõi mô phỏng, AI và hình vẽ của game. Các pha bóng là AI đá thật, được tìm theo hạt giống ngẫu nhiên cố định nên lần xuất nào cũng ra cùng một video.
- `trailer/trailer.js`: kịch bản cảnh, nhạc nền và hiệu ứng âm thanh tổng hợp. `trailer/mp4.js`: bộ đóng gói MP4 tự viết, không cần ffmpeg.

## Bản thử 2.5D (Three.js)

Thư mục `3d/` là bản sao độc lập: `3d/js/sim.js` và `3d/js/audio.js` chép từ bản 2D (luật chơi, AI, lướt giữ nguyên), còn `3d/main.js` dựng lại toàn bộ hình ảnh bằng Three.js (tải từ CDN jsDelivr): ngõ phố nhà ống, nhân vật chibi viền nét, vệt cầu, hạt hiệu ứng, bloom, camera bám cầu. Có tuỳ chọn đồ hoạ Cao/Thấp. Chưa có cốt truyện và chơi trực tuyến.
