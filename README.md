# TetGames 🧧

Không gian trò chơi hội xuân **TetGames** — được tách độc lập từ module game của `DuyYeuMan` để dễ dàng mở rộng thêm nhiều game mới cho **Tết 2027** và các năm tiếp theo.

## Tính năng hiện có
- **Menu chọn game** có tìm kiếm, lọc theo thể loại (*Dân gian, Chơi chung, May mắn, Game bài*).
- **4 game sẵn sàng chơi ngay**:
  - **Bầu Cua 3D**
  - **Bầu Cua Đấu Phòng** (Online P2P qua PeerJS + Party chung máy)
  - **Xin Quẻ Đầu Năm**
  - **Vòng Quay May Mắn**
- **Google SSO + Firestore** (tùy chọn, dùng chung project Firebase với `DuyYeuMan`):
  - Nếu chưa cấu hình `.env`, app tự động chạy ở **Chế độ Khách** (lưu `localStorage`).
  - Dữ liệu người chơi được tách riêng ở collection `tet_games_players` để không ảnh hưởng `DuyYeuMan`.
- **Bảng Xếp Hạng** (`/leaderboard`).
- **Sẵn sàng deploy GitHub Pages** (dùng `HashRouter` + `base: './'`).

## Chạy local
```bash
npm install
npm run dev
```

Để bật **Google SSO & Bảng xếp hạng**:
1. Copy `.env.example` thành `.env` và điền thông tin Firebase (có thể lấy giống file `.env` của `DuyYeuMan`).
2. Trên **Firebase Console**:
   - `Authentication` → `Sign-in method` → bật **Google**.
   - `Authentication` → `Settings` → `Authorized domains` → thêm `localhost` và `<username>.github.io`.
   - `Firestore Database` → đảm bảo Rules bảo vệ quyền Admin (không lưu email admin trong `.env` hay code public!):

```javascript
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    function isAdmin() {
      return request.auth != null &&
        get(/databases/$(database)/documents/tet_games_players/$(request.auth.uid)).data.role == 'admin';
    }

    match /tet_games_players/{userId} {
      allow read: if true;
      allow create: if request.auth != null && request.auth.uid == userId
        && !('role' in request.resource.data);
      allow update: if isAdmin() || (
        request.auth != null && request.auth.uid == userId
        && request.resource.data.role == resource.data.role
      );
    }

    match /tet_games_config/{docId} {
      allow read: if true;
      allow write: if isAdmin();
    }
  }
}
```
> Để cấp quyền Admin cho chính mình: vào **Firebase Console → Firestore → `tet_games_players` → chọn document UID của bạn → thêm field `role` (string) = `admin`**.

## Deploy lên GitHub Pages
1. Tạo repo mới tên `TetGames` trên GitHub và push code lên branch `main`.
2. Vào **Settings → Pages → Source** chọn **GitHub Actions**.
3. (Nếu dùng Google SSO) Vào **Settings → Secrets and variables → Actions** và thêm 5 secrets:
   - `VITE_FIREBASE_API_KEY`
   - `VITE_FIREBASE_AUTH_DOMAIN`
   - `VITE_FIREBASE_PROJECT_ID`
   - `VITE_FIREBASE_MESSAGING_SENDER_ID`
   - `VITE_FIREBASE_APP_ID`
4. Workflow `.github/workflows/deploy.yml` sẽ tự build và deploy mỗi khi push lên `main`.

## Cách nâng cấp cho các năm Tết sau
Chỉ cần sửa file [`src/config/season.ts`](src/config/season.ts) (`year`, `zodiac`, `seasonLabel`, `greeting`).

## Cách thêm game mới
1. Tạo thư mục & component game trong `src/games/<ten-game>/`.
2. Khai báo game trong mảng `GAMES` tại [`src/games/registry.ts`](src/games/registry.ts) với `status: 'available'`.
3. Gắn component tương ứng trong [`src/pages/GamePlayerPage.tsx`](src/pages/GamePlayerPage.tsx).

