import type {GameCategory, GameMeta} from '../types';

export const SCRATCH_LOGIN_JOIN_URL = 'https://scratch.mit.edu/join';

interface ScratchSeed {
  id: string;
  title: string;
  projectId: string;
  category: GameCategory;
  categoryLabel: string;
  description: string;
  howToPlay: string;
  unofficialNotice?: string;
  is3D?: boolean;
}

const MINECRAFT_NOTICE = 'Based on Minecraft, not an official game';
const ROBLOX_NOTICE = 'Based on Roblox, not an official game';
const AMONG_US_NOTICE = 'Based on Among Us, not an official game';
const ANIMAL_CROSSING_NOTICE = 'Based on Animal Crossing, not an official game';

const SCRATCH_SEEDS: ScratchSeed[] = [
  {
    id: 'scratch-create-a-snow-globe',
    title: 'Create a Snow Globe',
    projectId: '1398616528',
    category: 'vo-tri',
    categoryLabel: 'Vô tri',
    description:
      'Tự tay thiết kế quả cầu tuyết mùa đông của riêng bạn với hàng loạt mô hình nhà gỗ, cây thông và hiệu ứng tuyết rơi lấp lánh trên Scratch.',
    howToPlay:
      'Nhấn cờ xanh Scratch để bắt đầu, chọn nền, vật trang trí và lắc chuột để ngắm tuyết rơi bên trong quả cầu.',
  },
  {
    id: 'scratch-bird-nest-game',
    title: 'Bird Nest Game',
    projectId: '159330855',
    category: 'phan-xa',
    categoryLabel: 'Phản xạ',
    description:
      'Mini-game chăm chim và bảo vệ tổ chim đầy màu sắc được cộng đồng Scratch sáng tạo với thao tác cực kỳ dễ thương.',
    howToPlay:
      'Nhấn cờ xanh để vào game, dùng chuột hoặc phím mũi tên để điều khiển chim thu thập đồ và giữ an toàn cho tổ.',
  },
  {
    id: 'scratch-suitcase-clicker',
    title: 'Suitcase Clicker',
    projectId: '743477857',
    category: 'vo-tri',
    categoryLabel: 'Vô tri',
    description:
      'Trò chơi nhấn chuột mở vali vô tri gây nghiện: thu thập tiền xu từ chiếc vali thần kỳ và nâng cấp hàng loạt vật phẩm tự động.',
    howToPlay:
      'Nhấn liên tục vào chiếc vali để kiếm điểm, sau đó dùng điểm mua nâng cấp ở bảng bên cạnh.',
  },
  {
    id: 'scratch-moving-patterns',
    title: 'Moving Patterns',
    projectId: '722441721',
    category: 'xep-hinh',
    categoryLabel: 'Trí tuệ',
    description:
      'Tác phẩm hình học chuyển động và tương tác hoa văn thị giác cực kỳ cuốn mắt trên nền tảng Scratch.',
    howToPlay:
      'Nhấn cờ xanh và tương tác với chuột hoặc các nút trên màn hình để đổi nhịp điệu và hoa văn chuyển động.',
  },
  {
    id: 'scratch-interactive-medieval-castle',
    title: 'Interactive Medieval Castle',
    projectId: '662903628',
    category: 'vo-tri',
    categoryLabel: 'Vô tri',
    description:
      'Khám phá lâu đài trung cổ tương tác với hàng loạt căn phòng bí mật, nhân vật vui nhộn và chi tiết ẩn chờ bạn bấm vào.',
    howToPlay:
      'Nhấn cờ xanh rồi di chuyển hoặc chạm vào từng khu vực, cửa và nhân vật trong lâu đài để mở khóa bất ngờ.',
  },
  {
    id: 'scratch-pumpkin-designer',
    title: 'Pumpkin Designer',
    projectId: '1228257803',
    category: 'vo-tri',
    categoryLabel: 'Vô tri',
    description:
      'Tự do tạo hình quả bí ngô Halloween theo phong cách của bạn với đủ kiểu mắt, miệng, mũ và phụ kiện độc đáo.',
    howToPlay:
      'Chọn từng bộ phận từ thanh công cụ để ghép mặt bí ngô hài hước hoặc ma mị theo ý thích.',
  },
  {
    id: 'scratch-paper-minecraft',
    title: 'Paper Minecraft',
    projectId: '10128407',
    category: 'phan-xa',
    categoryLabel: 'Phản xạ',
    description:
      'Phiên bản sinh tồn 2D huyền thoại trên Scratch mô phỏng thế giới khối vuông đào mỏ, chế tạo và xây dựng công trình.',
    howToPlay:
      'Dùng phím A/D di chuyển, W nhảy, chuột trái đào/đặt khối, E mở túi đồ và 1–9 đổi ô vật phẩm.',
    unofficialNotice: MINECRAFT_NOTICE,
  },
  {
    id: 'scratch-minecraft-2d-end-city-update',
    title: 'Minecraft 2D: End City Update',
    projectId: '942962737',
    category: 'phan-xa',
    categoryLabel: 'Phản xạ',
    description:
      'Bản mở rộng End City 2D lấy cảm hứng từ Minecraft với khu vực End kỳ bí, khối mới và nhiều thử thách sinh tồn hấp dẫn.',
    howToPlay:
      'Điều khiển nhân vật bằng WASD hoặc phím mũi tên, dùng chuột để khai thác khối và khám phá thành phố End.',
    unofficialNotice: MINECRAFT_NOTICE,
  },
  {
    id: 'scratch-minecraft-platformer',
    title: 'Minecraft Platformer',
    projectId: '1000001730',
    category: 'phan-xa',
    categoryLabel: 'Phản xạ',
    description:
      'Vượt chướng ngại vật kiểu platformer qua các màn chơi khối vuông lấy cảm hứng từ Minecraft với nhiều bẫy gai và dung nham.',
    howToPlay:
      'Dùng phím mũi tên hoặc WASD để chạy và nhảy qua hố dung nham, chạm tới đích để qua màn tiếp theo.',
    unofficialNotice: MINECRAFT_NOTICE,
  },
  {
    id: 'scratch-minecraft-only-up',
    title: 'Minecraft Only Up',
    projectId: '1181975947',
    category: 'phan-xa',
    categoryLabel: 'Phản xạ',
    description:
      'Thử thách leo tháp khối vuông Only Up đòi hỏi căn từng cú nhảy thật chuẩn xác để vươn tới đỉnh cao nhất mà không rơi xuống đáy.',
    howToPlay:
      'Dùng WASD hoặc phím mũi tên để leo qua từng bệ khối trên cao, tránh trượt chân rơi xuống điểm xuất phát.',
    unofficialNotice: MINECRAFT_NOTICE,
  },
  {
    id: 'scratch-minecraft-clicker',
    title: 'Minecraft Clicker',
    projectId: '21610188',
    category: 'vo-tri',
    categoryLabel: 'Vô tri',
    description:
      'Game clicker cày cuốc khối vuông cực giải trí: nhấn liên tục để đào quặng, nâng cấp cúp và mở khóa thêm nhiều công cụ.',
    howToPlay:
      'Nhấn chuột liên tục vào khối trung tâm để thu thập tài nguyên rồi mua nâng cấp tự động đào.',
    unofficialNotice: MINECRAFT_NOTICE,
  },
  {
    id: 'scratch-minecraft-platformer-3',
    title: 'Minecraft Platformer 3',
    projectId: '843596889',
    category: 'phan-xa',
    categoryLabel: 'Phản xạ',
    description:
      'Phần 3 của chuỗi platformer thế giới khối vuông với các chướng ngại vật mới, màn nhảy tốc độ và thiết kế địa hình đa dạng.',
    howToPlay:
      'Nhấn WASD hoặc mũi tên để di chuyển, né gai nhọn và nhảy chính xác qua từng bệ đất đến cổng đích.',
    unofficialNotice: MINECRAFT_NOTICE,
  },
  {
    id: 'scratch-minecraft-run',
    title: 'Minecraft RUN',
    projectId: '728286315',
    category: 'phan-xa',
    categoryLabel: 'Phản xạ',
    description:
      'Trò chơi chạy vượt chướng ngại vật nhịp độ nhanh phong cách khối vuông Minecraft — phản xạ lẹ để tránh hố và quái vật.',
    howToPlay:
      'Nhấn Space, phím Lên hoặc chạm màn hình đúng lúc để nhảy qua chướng ngại vật khi tốc độ tăng dần.',
    unofficialNotice: MINECRAFT_NOTICE,
  },
  {
    id: 'scratch-minecraft-ish-mmo',
    title: 'Minecraft-ish MMO',
    projectId: '843162693',
    category: 'phan-xa',
    categoryLabel: 'Phản xạ',
    description:
      'Thế giới khối vuông nhiều người chơi phong cách MMO trên Scratch, nơi bạn di chuyển, xây dựng và gặp gỡ người chơi khác.',
    howToPlay:
      'Dùng WASD để đi lại, chuột để tương tác với khối và đăng nhập Scratch để kết nối Cloud MMO cùng mọi người.',
    unofficialNotice: MINECRAFT_NOTICE,
  },
  {
    id: 'scratch-minecraft-a-platformer-4',
    title: 'Minecraft A Platformer 4',
    projectId: '531323649',
    category: 'phan-xa',
    categoryLabel: 'Phản xạ',
    description:
      'Chặng phiêu lưu platformer thứ 4 với các thử thách nhảy bệ khối đầy bất ngờ và nhịp độ nhanh.',
    howToPlay:
      'Dùng các phím mũi tên hoặc WASD để điều khiển nhân vật vượt qua bẫy và về đích an toàn.',
    unofficialNotice: MINECRAFT_NOTICE,
  },
  {
    id: 'scratch-among-platformer-1',
    title: 'Among Platformer 1',
    projectId: '515787466',
    category: 'phan-xa',
    categoryLabel: 'Phản xạ',
    description:
      'Điều khiển phi hành đoàn tàu vũ trụ vượt qua các màn nhảy platformer kịch tính lấy cảm hứng từ Among Us.',
    howToPlay:
      'Dùng WASD hoặc phím mũi tên để chạy, nhảy né tia laser và tìm đường tới cửa thoát hiểm.',
    unofficialNotice: AMONG_US_NOTICE,
  },
  {
    id: 'scratch-among-platformer-2',
    title: 'Among Platformer 2',
    projectId: '520425799',
    category: 'phan-xa',
    categoryLabel: 'Phản xạ',
    description:
      'Phần 2 với các màn chơi trạm không gian khó hơn, nhiều bẫy di chuyển và thử thách căn nhịp nhảy cho phi hành gia.',
    howToPlay:
      'Dùng phím mũi tên hoặc WASD để vượt chướng ngại vật qua từng khoang tàu.',
    unofficialNotice: AMONG_US_NOTICE,
  },
  {
    id: 'scratch-among-platformer-3',
    title: 'Among Platformer 3',
    projectId: '527942670',
    category: 'phan-xa',
    categoryLabel: 'Phản xạ',
    description:
      'Phần 3 tiếp tục hành trình né bẫy trên phi thuyền với địa hình dốc, bệ nhảy bật cao và tốc độ phản xạ nhanh.',
    howToPlay:
      'Chạy và nhảy bằng WASD hoặc phím mũi tên, tránh chạm vào chướng ngại vật nguy hiểm.',
    unofficialNotice: AMONG_US_NOTICE,
  },
  {
    id: 'scratch-among-platformer-4',
    title: 'Among Platformer 4',
    projectId: '531323649',
    category: 'phan-xa',
    categoryLabel: 'Phản xạ',
    description:
      'Phần 4 của loạt game platformer phi hành đoàn với những màn nhảy chính xác và nhịp độ dồn dập.',
    howToPlay:
      'Điều khiển nhân vật bằng WASD hoặc phím mũi tên để vượt qua toàn bộ chướng ngại vật.',
    unofficialNotice: AMONG_US_NOTICE,
  },
  {
    id: 'scratch-create-your-own-clone-trooper',
    title: 'Create Your Own Clone Trooper',
    projectId: '541615666',
    category: 'vo-tri',
    categoryLabel: 'Vô tri',
    description:
      'Tùy biến chiến binh Clone Trooper của riêng bạn từ mũ giáp, hoa văn, màu sắc đến vũ khí và phụ kiện cực ngầu.',
    howToPlay:
      'Bấm chọn từng mục trang bị và màu sắc trên màn hình để phối bộ giáp chiến binh theo phong cách riêng.',
  },
  {
    id: 'scratch-cheese-clicker',
    title: 'Cheese Clicker',
    projectId: '668596821',
    category: 'vo-tri',
    categoryLabel: 'Vô tri',
    description:
      'Nhấn chuột vào miếng phô mai khổng lồ để sản xuất hàng núi phô mai và mở khóa dây chuyền nâng cấp hài hước.',
    howToPlay:
      'Click liên tục vào miếng phô mai để tích điểm và nâng cấp cửa hàng bên phải.',
  },
  {
    id: 'scratch-bakery-simulator-2-6',
    title: 'Bakery Simulator 2.6',
    projectId: '788527333',
    category: 'vo-tri',
    categoryLabel: 'Vô tri',
    description:
      'Mô phỏng tiệm bánh ngọt ấm cúng phiên bản 2.6: trộn bột, nướng bánh, phục vụ khách hàng và mở rộng tiệm bánh.',
    howToPlay:
      'Làm theo hướng dẫn trên quầy bếp, chọn nguyên liệu và kéo thả hoàn thành đơn bánh cho khách.',
  },
  {
    id: 'scratch-present-dropper',
    title: 'Present Dropper',
    projectId: '1253177550',
    category: 'phan-xa',
    categoryLabel: 'Phản xạ',
    description:
      'Căn thời điểm thả những hộp quà rơi đúng ống khói và mục tiêu bên dưới để ghi điểm thật cao.',
    howToPlay:
      'Nhấn phím Space hoặc click chuột đúng khoảnh khắc để thả hộp quà trúng vị trí cần giao.',
  },
  {
    id: 'scratch-cake-maker',
    title: 'Cake Maker',
    projectId: '684897115',
    category: 'vo-tri',
    categoryLabel: 'Vô tri',
    description:
      'Trò chơi trang trí và làm bánh kem dễ thương với nhiều lớp kem, trái cây và phụ kiện rực rỡ.',
    howToPlay:
      'Chọn cốt bánh, phết kem và gắn đồ trang trí bằng chuột để tạo ra chiếc bánh hoàn hảo.',
  },
  {
    id: 'scratch-make-a-cake-clicker-game',
    title: 'Make A Cake | Clicker Game',
    projectId: '869165237',
    category: 'vo-tri',
    categoryLabel: 'Vô tri',
    description:
      'Kết hợp làm bánh và clicker giải trí nhanh: chạm liên tục để nướng bánh tốc độ cao và mở khóa công thức mới.',
    howToPlay:
      'Nhấn liên tục vào khu vực làm bánh để tăng sản lượng và mua thêm nâng cấp tự động.',
  },
  {
    id: 'scratch-do-some-math',
    title: 'Do Some Math',
    projectId: '869164389',
    category: 'xep-hinh',
    categoryLabel: 'Trí tuệ',
    description:
      'Luyện tính nhẩm nhanh qua các phép toán cộng, trừ, nhân, chia trực quan gọn nhẹ ngay trên Scratch.',
    howToPlay:
      'Nhìn phép tính hiện trên màn hình và nhập hoặc chọn đáp án chính xác trong thời gian nhanh nhất.',
  },
  {
    id: 'scratch-just-hit-the-button',
    title: 'Just Hit The Button',
    projectId: '1438942364',
    category: 'vo-tri',
    categoryLabel: 'Vô tri',
    description:
      'Đúng như tên gọi — chỉ cần bấm cái nút! Nhưng mọi phản ứng bất ngờ sau mỗi lần bấm sẽ khiến bạn bật cười.',
    howToPlay:
      'Nhấn cờ xanh và bấm liên tục vào nút trên màn hình để khám phá toàn bộ các hiệu ứng vô tri.',
  },
  {
    id: 'scratch-bonsai-chess',
    title: 'Bonsai Chess',
    projectId: '86498104',
    category: 'xep-hinh',
    categoryLabel: 'Trí tuệ',
    description:
      'Bàn cờ vua gọn nhẹ nhưng có trí tuệ nhân tạo thông minh, phù hợp để thử sức đấu trí nhanh ngay trên trình duyệt.',
    howToPlay:
      'Click chọn quân cờ của bạn rồi bấm vào ô hợp lệ để đi nước cờ và đối đầu với AI.',
  },
  {
    id: 'scratch-waffle-clicker',
    title: 'Waffle Clicker',
    projectId: '625878759',
    category: 'vo-tri',
    categoryLabel: 'Vô tri',
    description:
      'Nhấn vào chiếc bánh quế vàng giòn để nướng thêm hàng tá waffle thơm lừng và nâng cấp tiệm bánh tự động.',
    howToPlay:
      'Nhấn chuột liên tục vào bánh quế ở giữa màn hình và đầu tư điểm vào bảng nâng cấp.',
  },
  {
    id: 'scratch-sushi-shop-simulator',
    title: 'Sushi Shop Simulator',
    projectId: '1030554067',
    category: 'vo-tri',
    categoryLabel: 'Vô tri',
    description:
      'Quản lý quầy sushi nhộn nhịp: nhận đơn, cuộn sushi đúng nguyên liệu và phục vụ thực khách kịp thời gian.',
    howToPlay:
      'Xem món khách gọi rồi chọn đúng nguyên liệu chế biến và đưa ra quầy trước khi khách mất kiên nhẫn.',
  },
  {
    id: 'scratch-bubble-pop',
    title: 'Bubble Pop',
    projectId: '1125592691',
    category: 'asmr',
    categoryLabel: 'ASMR',
    description:
      'Bấm nổ những quả bong bóng xà phòng căng tròn kèm hiệu ứng âm thanh bóp bóng nhẹ nhàng xả stress.',
    howToPlay:
      'Chạm hoặc click chuột để làm nổ các bong bóng bay lên trên màn hình.',
  },
  {
    id: 'scratch-house-tycoon',
    title: 'House Tycoon',
    projectId: '805534085',
    category: 'vo-tri',
    categoryLabel: 'Vô tri',
    description:
      'Xây dựng và nâng cấp từng tầng ngôi nhà mơ ước từ căn phòng đơn giản thành biệt thự hoành tráng.',
    howToPlay:
      'Kiếm tiền bằng cách bấm nút hoặc đầu tư nguồn thu rồi mua dần các nội thất, phòng mới cho ngôi nhà.',
  },
  {
    id: 'scratch-pick-a-lock',
    title: 'Pick A Lock',
    projectId: '1132475012',
    category: 'phan-xa',
    categoryLabel: 'Phản xạ',
    description:
      'Thử thách căn thời điểm siêu chuẩn để mở khóa ổ khóa xoay vòng — chỉ cần bấm đúng khoảnh khắc kim chạm chốt.',
    howToPlay:
      'Quan sát kim xoay quanh ổ khóa và nhấn chuột hoặc Space đúng lúc kim trùng vạch mục tiêu.',
  },
  {
    id: 'scratch-paris-parkour',
    title: 'Paris Parkour',
    projectId: '550804919',
    category: 'phan-xa',
    categoryLabel: 'Phản xạ',
    description:
      'Chạy nhảy parkour qua các mái nhà Paris đầy phong cách, né chướng ngại vật và giữ nhịp nhảy thật mượt.',
    howToPlay:
      'Dùng phím mũi tên hoặc WASD để chạy, nhảy qua khoảng trống và chinh phục toàn bộ chặng đường.',
  },
  {
    id: 'scratch-roblox-3d-obby',
    title: 'Roblox 3d Obby',
    projectId: '400481004',
    category: 'phan-xa',
    categoryLabel: 'Phản xạ',
    description:
      'Thử thách vượt chướng ngại vật Obby góc nhìn 3D trên Scratch lấy cảm hứng từ các đường chạy Roblox kinh điển.',
    howToPlay:
      'Dùng WASD hoặc phím mũi tên để di chuyển, Space để nhảy qua các bệ lơ lửng tới vạch đích.',
    unofficialNotice: ROBLOX_NOTICE,
    is3D: true,
  },
  {
    id: 'scratch-roblox-3d-obby-2',
    title: 'Roblox 3d Obby 2',
    projectId: '633451598',
    category: 'phan-xa',
    categoryLabel: 'Phản xạ',
    description:
      'Phần 2 của đường chạy Obby 3D với nhiều đoạn nhảy khó hơn, đường hẹp và tốc độ xử lý nhanh hơn.',
    howToPlay:
      'Điều khiển bằng WASD / phím mũi tên và nhảy bằng Space qua từng chướng ngại vật 3D.',
    unofficialNotice: ROBLOX_NOTICE,
    is3D: true,
  },
  {
    id: 'scratch-roblox-multiplayer-obby',
    title: 'Roblox Multiplayer Obby',
    projectId: '884344607',
    category: 'phan-xa',
    categoryLabel: 'Phản xạ',
    description:
      'Đường chạy Obby có thể thấy người chơi khác trực tuyến qua Scratch Cloud để cùng đua về đích.',
    howToPlay:
      'Dùng WASD hoặc mũi tên để vượt chướng ngại vật; đăng nhập Scratch để hiển thị tên và đua Cloud cùng bạn bè.',
    unofficialNotice: ROBLOX_NOTICE,
  },
  {
    id: 'scratch-roblox-obby-asmr',
    title: 'Roblox Obby Asmr',
    projectId: '511150744',
    category: 'asmr',
    categoryLabel: 'ASMR',
    description:
      'Đường nhảy Obby kết hợp âm thanh tương tác êm tai và màu sắc dịu mắt giúp vừa nhảy chướng ngại vừa thư giãn.',
    howToPlay:
      'Dùng phím mũi tên hoặc WASD để di chuyển và nhảy nhẹ nhàng qua từng bệ khối.',
    unofficialNotice: ROBLOX_NOTICE,
  },
  {
    id: 'scratch-cube-v0-19',
    title: 'Cube v0.19',
    projectId: '948573479',
    category: 'phan-xa',
    categoryLabel: 'Phản xạ',
    description:
      'Điều khiển khối lập phương vượt qua hàng loạt thử thách, gai nhọn và nhịp nhảy tốc độ cao trong phiên bản Cube v0.19 trên Scratch.',
    howToPlay:
      'Nhấn cờ xanh Scratch để bắt đầu, dùng Space, chuột trái hoặc phím mũi tên để nhảy né chướng ngại vật qua từng màn.',
  },
  {
    id: 'scratch-light-switch-simulator',
    title: 'Light Switch Simulator',
    projectId: '46586216',
    category: 'vo-tri',
    categoryLabel: 'Vô tri',
    description:
      'Trình mô phỏng bật tắt công tắc đèn vô tri nhưng cực kỳ vui nhộn trên Scratch với âm thanh lách tách và các phản ứng bất ngờ.',
    howToPlay:
      'Nhấn cờ xanh Scratch rồi bấm vào công tắc đèn trên màn hình để bật tắt liên tục và khám phá chi tiết ẩn.',
  },
  {
    id: 'scratch-ice-cream-maker',
    title: 'Ice Cream Maker',
    projectId: '49083842',
    category: 'vo-tri',
    categoryLabel: 'Vô tri',
    description:
      'Tự tay chọn ốc quế, múc từng viên kem mát lạnh và rắc topping đầy màu sắc theo sở thích của bạn.',
    howToPlay:
      'Nhấn chọn loại bánh quế, vị kem và các món trang trí trên màn hình để hoàn thành ly kem thật đẹp mắt.',
  },
  {
    id: 'scratch-baking-gingerbread',
    title: 'Baking Gingerbread',
    projectId: '88348389',
    category: 'vo-tri',
    categoryLabel: 'Vô tri',
    description:
      'Trổ tài làm bánh quy gừng thơm lừng từ khâu trộn bột, tạo hình đến nướng bánh và trang trí kem đường cực dễ thương.',
    howToPlay:
      'Thực hiện từng bước theo hướng dẫn trên quầy bếp, chọn nguyên liệu và trang trí bánh quy gừng bằng chuột.',
  },
  {
    id: 'scratch-ballerina-dress-up',
    title: 'Ballerina Dress Up',
    projectId: '263137099',
    category: 'vo-tri',
    categoryLabel: 'Vô tri',
    description:
      'Phối trang phục múa ba-lê lộng lẫy với đủ kiểu váy xòe, giày múa, kiểu tóc và phụ kiện sân khấu tinh tế.',
    howToPlay:
      'Click chọn các món trang phục, kiểu tóc và phụ kiện bên cạnh để biến hóa cho vũ công ba-lê.',
  },
  {
    id: 'scratch-cheese-clicker-classic',
    title: 'Cheese Clicker',
    projectId: '463354520',
    category: 'vo-tri',
    categoryLabel: 'Vô tri',
    description:
      'Phiên bản Cheese Clicker cổ điển trên Scratch: bấm liên tục vào miếng phô mai vàng béo ngậy để tích điểm và mua nâng cấp.',
    howToPlay:
      'Click chuột liên tục vào miếng phô mai ở giữa màn hình rồi mở khóa các nâng cấp tăng sản lượng.',
  },
  {
    id: 'scratch-playground-clicker',
    title: 'Playground Clicker',
    projectId: '922900728',
    category: 'vo-tri',
    categoryLabel: 'Vô tri',
    description:
      'Trò chơi clicker chủ đề sân chơi tuổi thơ vui nhộn: chạm để thu thập điểm và mở khóa thêm nhiều trò chơi quanh sân.',
    howToPlay:
      'Nhấn liên tục vào khu vực chính để kiếm điểm, sau đó nâng cấp vật phẩm trong cửa hàng.',
  },
  {
    id: 'scratch-waffle-tic-tac-toe',
    title: 'Waffle Tic Tac Toe',
    projectId: '983868108',
    category: 'xep-hinh',
    categoryLabel: 'Trí tuệ',
    description:
      'Cờ ca-rô Tic Tac Toe biến tấu trên mặt bánh quế waffle giòn rụm kèm tạo hình đồ ăn siêu dễ thương.',
    howToPlay:
      'Click chọn ô trên bàn cờ bánh quế để xếp 3 ký hiệu thẳng hàng trước đối thủ.',
  },
  {
    id: 'scratch-cat-escape-room',
    title: 'Scratch Cat Escape Room',
    projectId: '1097108063',
    category: 'xep-hinh',
    categoryLabel: 'Trí tuệ',
    description:
      'Cùng chú mèo Scratch giải mã manh mối, tìm vật phẩm ẩn và mở khóa các cánh cửa để thoát khỏi căn phòng bí ẩn.',
    howToPlay:
      'Quan sát kỹ căn phòng, click thu thập đồ vật và giải từng câu đố logic để tìm đường thoát.',
  },
  {
    id: 'scratch-animal-stacking',
    title: 'Animal Stacking',
    projectId: '625689333',
    category: 'phan-xa',
    categoryLabel: 'Phản xạ',
    description:
      'Xếp chồng những chú thú bông tròn trĩnh lên thật cao mà không làm đổ tháp — đòi hỏi sự khéo léo và căn nhịp chuẩn xác.',
    howToPlay:
      'Căn đúng vị trí thả thú vật rơi xuống chồng lên nhau thật cân bằng để lập kỷ lục chiều cao.',
  },
  {
    id: 'scratch-decorate-a-party',
    title: 'Decorate A Party',
    projectId: '1013890361',
    category: 'vo-tri',
    categoryLabel: 'Vô tri',
    description:
      'Tự tay trang trí bữa tiệc rực rỡ với bóng bay, bánh kem, dây cờ và ánh đèn lung linh theo phong cách của bạn.',
    howToPlay:
      'Chọn từng món đồ trang trí và sắp xếp vị trí trong phòng tiệc bằng chuột.',
  },
  {
    id: 'scratch-animal-dodging-ultimate',
    title: 'Animal Dodging Ultimate',
    projectId: '930350974',
    category: 'phan-xa',
    categoryLabel: 'Phản xạ',
    description:
      'Thử thách né tránh tốc độ cao với đủ loài động vật lao tới bất ngờ từ nhiều hướng — càng sống sót lâu điểm càng cao.',
    howToPlay:
      'Dùng phím mũi tên, WASD hoặc chuột để điều khiển nhân vật né toàn bộ động vật trên màn hình.',
  },
  {
    id: 'scratch-animal-dodge',
    title: 'Animal Dodge',
    projectId: '378419234',
    category: 'phan-xa',
    categoryLabel: 'Phản xạ',
    description:
      'Mini-game phản xạ nhanh gọn: di chuyển linh hoạt để tránh né đàn thú chạy ngang qua và gom vật phẩm thưởng.',
    howToPlay:
      'Dùng phím mũi tên hoặc chuột để lách qua khoảng trống an toàn và tránh va chạm.',
  },
  {
    id: 'scratch-animal-crossing-scratch',
    title: 'Animal Crossing Scratch!',
    projectId: '42536168',
    category: 'vo-tri',
    categoryLabel: 'Vô tri',
    description:
      'Khám phá thị trấn yên bình lấy cảm hứng từ Animal Crossing ngay trên Scratch: dạo chơi, trò chuyện với cư dân và thư giãn.',
    howToPlay:
      'Dùng phím mũi tên hoặc WASD để đi quanh làng, nhấn chuột hoặc phím tương tác để nói chuyện và hái đồ.',
    unofficialNotice: ANIMAL_CROSSING_NOTICE,
  },
  {
    id: 'scratch-animal-crossing-villager-maker',
    title: 'Animal Crossing Villager Maker',
    projectId: '362101204',
    category: 'vo-tri',
    categoryLabel: 'Vô tri',
    description:
      'Công cụ thiết kế cư dân làng động vật dễ thương theo phong cách Animal Crossing với hàng loạt kiểu tai, mắt, màu lông và trang phục.',
    howToPlay:
      'Bấm chọn từng mục ngoại hình và phụ kiện trên màn hình để tạo nhân vật Villager độc đáo của riêng bạn.',
    unofficialNotice: ANIMAL_CROSSING_NOTICE,
  },
  {
    id: 'scratch-doors-scratch',
    title: 'Doors Scratch',
    projectId: '726546009',
    category: 'phan-xa',
    categoryLabel: 'Phản xạ',
    description:
      'Phiên bản 2D hồi hộp lấy cảm hứng từ tựa game DOORS trên Roblox: mở từng cánh cửa bí ẩn, tìm chìa khóa và né thực thể rình rập.',
    howToPlay:
      'Di chuyển bằng phím mũi tên hoặc WASD, mở tủ trốn kịp thời khi đèn nhấp nháy để vượt qua các cánh cửa.',
    unofficialNotice: ROBLOX_NOTICE,
  },
  {
    id: 'scratch-roblox-online-scratch',
    title: 'Roblox Online Scratch',
    projectId: '1200126444',
    category: 'phan-xa',
    categoryLabel: 'Phản xạ',
    description:
      'Sảnh chơi trực tuyến lấy cảm hứng từ Roblox trên Scratch cho phép tùy chỉnh nhân vật, di chuyển và tương tác cùng người chơi khác.',
    howToPlay:
      'Dùng WASD hoặc phím mũi tên để di chuyển; đăng nhập Scratch nếu muốn đồng bộ tên và kết nối Cloud.',
    unofficialNotice: ROBLOX_NOTICE,
  },
  {
    id: 'scratch-potato-simulator',
    title: 'Potato Simulator',
    projectId: '793383109',
    category: 'vo-tri',
    categoryLabel: 'Vô tri',
    description:
      'Trình mô phỏng củ khoai tây vô tri hài hước: click cày khoai tây, mở khóa skin lạ đời và nâng cấp dây chuyền sản xuất.',
    howToPlay:
      'Nhấn liên tục vào củ khoai tây để tăng số lượng và mua nâng cấp trong bảng điều khiển.',
  },
  {
    id: 'scratch-parking-simulator',
    title: 'Parking Simulator',
    projectId: '535869509',
    category: 'phan-xa',
    categoryLabel: 'Phản xạ',
    description:
      'Thử thách điều khiển vô-lăng lùi chuồng và đỗ xe gọn gàng vào đúng vạch mà không va quẹt xe xung quanh.',
    howToPlay:
      'Dùng phím mũi tên hoặc WASD để tăng tốc, lùi và đánh lái đưa xe vào đúng ô đỗ quy định.',
  },
  {
    id: 'scratch-iphone-simulator',
    title: 'iPhone Simulator',
    projectId: '326210738',
    category: 'vo-tri',
    categoryLabel: 'Vô tri',
    description:
      'Mô phỏng chiếc điện thoại iPhone ảo trên Scratch với màn hình khóa, kho ứng dụng mini, âm thanh và nhiều hiệu ứng tương tác thú vị.',
    howToPlay:
      'Click trực tiếp lên màn hình điện thoại để mở khóa, bấm mở từng ứng dụng và trải nghiệm các tính năng bên trong.',
  },
  {
    id: 'scratch-clockz-puzzle-game',
    title: 'Clockz - Puzzle Game',
    projectId: '1445402401',
    category: 'xep-hinh',
    categoryLabel: 'Trí tuệ',
    description:
      'Trò chơi giải đố xoay đồng hồ thông minh: căn chỉnh các kim đồng hồ theo chuỗi phản ứng để xóa sạch bàn chơi.',
    howToPlay:
      'Click vào các mặt đồng hồ để xoay hướng kim và kích hoạt dây chuyền giải đố qua từng màn.',
  },
];

export const SCRATCH_EMBED_GAMES: GameMeta[] = SCRATCH_SEEDS.map((seed) => ({
  id: seed.id,
  title: seed.title,
  category: seed.category,
  categoryLabel: seed.categoryLabel,
  duration: seed.is3D ? '3D · Web ngoài · Scratch' : 'Web ngoài · Scratch',
  description: seed.description,
  howToPlay: seed.howToPlay,
  scoreUnit: 'lượt',
  scoreDirection: 'higher',
  bgTone: '#f2eefb',
  externalUrl: `https://scratch.mit.edu/projects/${seed.projectId}/embed`,
  coverImage: `https://uploads.scratch.mit.edu/get_image/project/${seed.projectId}_480x360.png`,
  sourceLabel: 'scratch.mit.edu',
  collectionCredit: 'scratch.mit.edu',
  ...(seed.unofficialNotice ? {unofficialNotice: seed.unofficialNotice} : {}),
}));

export const SCRATCH_EMBED_MAP = new Map(
  SCRATCH_EMBED_GAMES.map((g, i) => [g.id, {meta: g, index: i}]),
);
