import type {SitePageId} from '../utils/siteRoutes';

export interface FaqEntry {
  id: string;
  question: string;
  answer: string;
}

export interface PolicySection {
  id: string;
  index: string;
  heading: string;
  paragraphs: string[];
  bullets?: string[];
  links?: Array<{label: string; url: string}>;
  faqs?: FaqEntry[];
}

export interface SitePageDefinition {
  id: SitePageId;
  kicker: string;
  title: string;
  summary: string;
  updatedAt: string;
  sections: PolicySection[];
  highlights?: Array<{label: string; value: string}>;
  dmcaTemplate?: string;
}

export interface CatalogSummaryStats {
  totalGames: number;
  localGames: number;
  externalGames: number;
}

export const SITE_CONTACT_EMAIL = 'gamevotrivn@gmail.com';
export const DMCA_CONTACT_EMAIL = 'gamevotrivn@gmail.com';

export const OFFICIAL_SITE_DOMAINS: ReadonlyArray<{label: string; url: string}> = [
  {label: 'https://play.gamevotrivn.workers.dev/', url: 'https://play.gamevotrivn.workers.dev/'},
  {label: 'https://gamevotri.github.io/', url: 'https://gamevotri.github.io/'},
];

export function getSitePageDefinition(
  pageId: SitePageId,
  stats: CatalogSummaryStats,
): SitePageDefinition {
  const updatedAt = '27/12/2026';

  switch (pageId) {
    case 'about':
      return {
        id: 'about',
        kicker: 'Thông tin nền tảng',
        title: 'Giới thiệu về Game Vô Tri',
        summary:
          'Game Vô Tri là thư viện mini-game chơi ngay trên trình duyệt, tập hợp các trò chơi ASMR, phản xạ, trí tuệ, may rủi, 2–4 người chơi và các trò giải trí nhẹ nhàng giúp xả stress nhanh mà không cần cài đặt hay tạo tài khoản.',
        updatedAt,
        highlights: [
          {label: 'Tổng số trò chơi', value: `${stats.totalGames} trò`},
          {label: 'Mini-game nội bộ', value: `${stats.localGames} trò`},
          {label: 'Game web ngoài tuyển chọn', value: `${stats.externalGames} trò`},
          {label: 'Âm thanh ASMR thu âm thực', value: '62 tệp âm thanh'},
        ],
        sections: [
          {
            id: 'muc-tieu',
            index: '01',
            heading: 'Mục tiêu xây dựng',
            paragraphs: [
              'Trang web ra đời với một ý tưởng đơn giản: khi bạn có vài phút nghỉ ngơi giữa giờ học hoặc giờ làm, bạn có thể mở trình duyệt và chơi ngay một trò vui nhộn mà không gặp tường đăng nhập, cửa sổ quảng cáo che màn hình hay yêu cầu tải ứng dụng nặng.',
              'Mọi mini-game nội bộ đều được thiết kế theo hướng phản hồi tức thì, điều khiển đơn giản bằng chuột, bàn phím hoặc thao tác chạm trên điện thoại.',
            ],
          },
          {
            id: 'trai-nghiem-asmr-va-nhung',
            index: '02',
            heading: 'Trải nghiệm ASMR và khung chơi game nhúng',
            paragraphs: [
              'Nhóm trò chơi ASMR sử dụng nguồn âm thanh thu âm thực theo giấy phép mở (CC0, CC BY 4.0 và Pixabay) kết hợp xử lý Web Audio API để giảm độ trễ khi bóp, gõ, cắt hoặc tương tác vật thể.',
              'Đối với các trò chơi nhúng từ website bên ngoài, sân khấu chơi hỗ trợ căn giữa màn hình, đổi tỉ lệ khung hình (Tự động, 16:9, 4:3, 9:16, 1:1, Đầy khung), phóng to/thu nhỏ và lưu cấu hình riêng cho từng trò ngay trên trình duyệt của bạn.',
            ],
          },
          {
            id: 'luu-tru-cuc-bo',
            index: '03',
            heading: 'Lưu điểm số và quyền riêng tư mặc định',
            paragraphs: [
              'Kỷ lục điểm cao, số lượt chơi, danh sách yêu thích, trạng thái tắt tiếng và cấu hình khung hình đều được lưu trực tiếp trong localStorage trên thiết bị của bạn.',
              'Bạn có thể đặt lại toàn bộ dữ liệu đã lưu bất kỳ lúc nào bằng nút "Đặt lại kỷ lục đã lưu" ở cuối trang.',
            ],
          },
          {
            id: 'nguon-dong-gop',
            index: '04',
            heading: 'Nguồn mở và ghi nhận tác giả',
            paragraphs: [
              'Bên cạnh các mini-game do Game Vô Tri phát triển, trang web tuyển chọn thêm các trò chơi HTML5 mã nguồn mở và các gói âm thanh tự do từ cộng đồng:',
            ],
            bullets: [
              'Kho trò chơi mã nguồn mở: github.com/leereilly/games và github.com/CoolDude2349/Offline-HTML-Games-Pack.',
              'Game nhúng chia sẻ trực tiếp từ trang gốc: y8.com (không sao chép hay lưu trữ lại tệp nguồn của bên thứ ba).',
              'Thư viện âm thanh ASMR: Rez SFX, free-sfx-library, Mechvibes và Moodist.',
            ],
          },
          {
            id: 'ten-mien-chinh-thuc',
            index: '05',
            heading: 'Danh sách domain chính thức',
            paragraphs: [
              'Để truy cập đúng phiên bản chính thức và an toàn của Game Vô Tri, bạn hãy sử dụng các địa chỉ sau:',
            ],
            links: [...OFFICIAL_SITE_DOMAINS],
          },
        ],
      };

    case 'faq':
      return {
        id: 'faq',
        kicker: 'Giải đáp nhanh',
        title: 'Câu hỏi thường gặp',
        summary:
          'Tổng hợp những thắc mắc phổ biến nhất về cách chơi, lưu điểm số, khắc phục sự cố game nhúng, công cụ lớp học và quyền riêng tư trên Game Vô Tri.',
        updatedAt,
        sections: [
          {
            id: 'truy-cap-va-thiet-bi',
            index: '01',
            heading: 'Truy cập và thiết bị',
            paragraphs: [],
            faqs: [
              {
                id: 'khong-can-tai-khoan',
                question: 'Chơi game trên Game Vô Tri có cần đăng nhập hay tải ứng dụng không?',
                answer:
                  `Không. Toàn bộ ${stats.totalGames} trò chơi trên Game Vô Tri đều chạy trực tiếp ngay trên trình duyệt web, hoàn toàn miễn phí và không yêu cầu tạo tài khoản hay cài đặt thêm phần mềm.`,
              },
              {
                id: 'domain-chinh-thuc',
                question: 'Các địa chỉ truy cập chính thức của Game Vô Tri là gì?',
                answer:
                  'Hai tên miền chính thức hiện tại của nền tảng là https://play.gamevotrivn.workers.dev/ và https://gamevotri.github.io/. Bạn nên đánh dấu một trong hai địa chỉ này để truy cập đúng phiên bản an toàn.',
              },
              {
                id: 'choi-tren-dien-thoai',
                question: 'Tôi có thể chơi trên điện thoại hoặc máy tính bảng không?',
                answer:
                  'Có. Giao diện web và phần lớn mini-game tự động thích ứng cho màn hình cảm ứng. Những trò cần nhiều phím sẽ có gợi ý điều khiển ngay dưới sân khấu hoặc đánh dấu tag phù hợp.',
              },
            ],
          },
          {
            id: 'diem-so-va-bang-xep-hang',
            index: '02',
            heading: 'Điểm số, Yêu thích và Bảng xếp hạng',
            paragraphs: [],
            faqs: [
              {
                id: 'luu-ky-luc-o-dau',
                question: 'Kỷ lục điểm cao và danh sách Yêu thích được lưu ở đâu?',
                answer:
                  'Mọi kỷ lục cá nhân, số lượt chơi của bạn, danh sách Yêu thích và tùy chọn khung hình đều được lưu cục bộ trong trình duyệt (localStorage). Bạn có thể xuất/nhập hoặc xóa sạch trong phần Cài đặt bất kỳ lúc nào.',
              },
              {
                id: 'dong-bo-thiet-bi',
                question: 'Vì sao đổi sang trình duyệt hoặc thiết bị khác lại không thấy điểm cá nhân cũ?',
                answer:
                  'Vì Game Vô Tri không thu thập tài khoản người dùng để bảo vệ quyền riêng tư, tiến trình chơi chỉ lưu trên từng trình duyệt. Trong phần Cài đặt & Quản lý dữ liệu, bạn có thể sao lưu dữ liệu ra tệp để chuyển sang máy mới.',
              },
              {
                id: 'bang-xep-hang-hoat-dong',
                question: 'Bảng xếp hạng trang chủ tính điểm như thế nào?',
                answer:
                  'Bảng xếp hạng tổng hợp lượt chơi và lượt thích từ cộng đồng theo thời gian thực để gợi ý những trò đang được yêu thích nhất trên cả hai mục Chơi nhiều và Thích nhiều.',
              },
            ],
          },
          {
            id: 'game-nhung-va-su-co',
            index: '03',
            heading: 'Game web ngoài và khắc phục sự cố',
            paragraphs: [],
            faqs: [
              {
                id: 'loi-khong-choi-duoc-khu-vuc',
                question: 'Tại sao một số trò web ngoài hiện thông báo chưa thể chơi ở khu vực của bạn?',
                answer:
                  'Một số nhà cung cấp bên thứ ba giới hạn nhúng theo khu vực địa lý, mạng công ty/trường học hoặc chính sách bảo mật trình duyệt. Bạn có thể bấm "Thử kết nối lại" trên màn hình chờ, đổi mạng khác hoặc chọn chơi hơn 480 mini-game nội bộ luôn hoạt động ổn định.',
              },
              {
                id: 'chinh-ti-le-man-hinh',
                question: 'Làm thế nào để phóng to hoặc đổi tỉ lệ khung hình cho vừa màn hình?',
                answer:
                  'Phía trên khung trò chơi luôn có thanh điều khiển cho phép chọn tỉ lệ (Tự động, 16:9, 4:3, 9:16, 1:1, Đầy khung), mở toàn màn hình và bật/tắt âm thanh riêng.',
              },
            ],
          },
          {
            id: 'lop-hoc-giai-dau-va-tools',
            index: '04',
            heading: 'Cho lớp học, Giải đấu và Tools Vô Tri',
            paragraphs: [],
            faqs: [
              {
                id: 'cong-cu-lop-hoc',
                question: 'Mục "Cho lớp học" gồm những gì và dùng như thế nào?',
                answer:
                  'Đây là bộ công cụ hỗ trợ giảng dạy và sinh hoạt nhóm như Đua Vịt Lớp Học, Vòng Quay Tên, Chia Nhóm, Xúc Xắc, Bảng Điểm, Thẻ Ghi Nhớ và Câu Cá Chọn Tên. Giáo viên có thể nhập danh sách học sinh trực tiếp để gọi tên hoặc chia đội.',
              },
              {
                id: 'tools-vo-tri-bao-mat',
                question: 'Tệp và ảnh đưa vào Tools Vô Tri có bị tải lên máy chủ ngoài không?',
                answer:
                  'Không. Cả 3 công cụ Convert file, Pick color và Remove background đều xử lý hoàn toàn trên trình duyệt của bạn. Lịch sử tệp tạm được giữ cục bộ tối đa 24 giờ trên máy để bạn tiện tải lại.',
              },
            ],
          },
        ],
      };

    case 'privacy':
      return {
        id: 'privacy',
        kicker: 'Quyền riêng tư',
        title: 'Chính Sách Bảo Mật',
        summary:
          'Game Vô Tri hoạt động theo nguyên tắc tối thiểu hóa dữ liệu: không yêu cầu đăng ký tài khoản, không thu thập hồ sơ cá nhân và lưu trữ tiến trình chơi ngay trên trình duyệt của bạn.',
        updatedAt,
        sections: [
          {
            id: 'thong-tin-khong-thu-thap',
            index: '01',
            heading: 'Dữ liệu chúng tôi không thu thập',
            paragraphs: [
              'Bạn có thể truy cập và chơi toàn bộ trò chơi trên Game Vô Tri mà không cần cung cấp họ tên, địa chỉ email, số điện thoại, mật khẩu hay thông tin thanh toán.',
              'Chúng tôi không bán, trao đổi hoặc chia sẻ thông tin nhận dạng cá nhân của người dùng cho bất kỳ bên môi giới dữ liệu nào.',
            ],
          },
          {
            id: 'du-lieu-luu-tren-trinh-duyet',
            index: '02',
            heading: 'Dữ liệu lưu cục bộ trên trình duyệt (LocalStorage)',
            paragraphs: [
              'Để giữ lại trải nghiệm chơi giữa các lần mở trang, trình duyệt của bạn chỉ lưu các thông số kỹ thuật sau ở bộ nhớ cục bộ:',
            ],
            bullets: [
              'Điểm kỷ lục cao nhất và số lượt đã chơi cho từng mini-game (khóa lưu: game_vo_tri_progress_v1).',
              'Danh sách trò chơi bạn đánh dấu Yêu thích, tùy chọn tắt/bật âm thanh và cấu hình vòng quay may mắn.',
              'Tùy chỉnh tỉ lệ khung hình, mức thu phóng và căn giữa cho từng game nhúng (khóa lưu: game-vo-tri-embed-frame-v1).',
            ],
          },
          {
            id: 'noi-dung-nhung-ben-thu-ba',
            index: '03',
            heading: 'Trò chơi nhúng và liên kết bên thứ ba',
            paragraphs: [
              'Khi bạn mở một trò chơi thuộc nguồn web ngoài (chẳng hạn từ y8.com), trình duyệt sẽ tải trực tiếp khung nhúng từ máy chủ của nhà cung cấp gốc. Thẻ nhúng được thiết lập thuộc tính referrerPolicy="no-referrer" và sandbox nhằm giới hạn quyền truy cập vào trang chủ của chúng tôi.',
              'Các trang web bên ngoài có thể tự sử dụng cookie hoặc bộ nhớ trình duyệt theo chính sách bảo mật riêng của họ. Nếu bạn muốn tránh mọi tương tác nhúng, bạn có thể lọc và chơi riêng các mini-game nội bộ.',
            ],
          },
          {
            id: 'kiem-soat-va-xoa-du-lieu',
            index: '04',
            heading: 'Quyền kiểm soát và xóa dữ liệu của bạn',
            paragraphs: [
              'Bạn toàn quyền xóa mọi kỷ lục và danh sách yêu thích đã lưu bằng cách nhấn "Đặt lại kỷ lục đã lưu" ở chân trang hoặc xóa dữ liệu trang web trong cài đặt trình duyệt.',
              `Mọi thắc mắc liên quan đến quyền riêng tư có thể gửi về địa chỉ ${SITE_CONTACT_EMAIL}.`,
            ],
          },
        ],
      };

    case 'terms':
      return {
        id: 'terms',
        kicker: 'Thỏa thuận sử dụng',
        title: 'Điều khoản dịch vụ',
        summary:
          'Bằng việc truy cập và sử dụng Game Vô Tri, bạn đồng ý tuân thủ các nguyên tắc sử dụng hợp lý, tôn trọng quyền sở hữu trí tuệ và các giới hạn trách nhiệm nêu dưới đây.',
        updatedAt,
        sections: [
          {
            id: 'pham-vi-dich-vu',
            index: '01',
            heading: 'Phạm vi sử dụng miễn phí',
            paragraphs: [
              'Game Vô Tri cung cấp nền tảng giải trí trình duyệt miễn phí cho mục đích cá nhân, học tập và thư giãn phi thương mại.',
              'Chúng tôi có quyền cập nhật, bổ sung, tạm ẩn hoặc gỡ bỏ bất kỳ trò chơi nào trong danh mục mà không cần thông báo trước nếu trò chơi bị lỗi kỹ thuật hoặc ngừng hoạt động từ phía nguồn gốc.',
            ],
          },
          {
            id: 'hanh-vi-bi-cam',
            index: '02',
            heading: 'Các hành vi không được phép',
            paragraphs: [
              'Khi sử dụng trang web, bạn cam kết không thực hiện các hành vi gây ảnh hưởng tới hệ thống hoặc cộng đồng:',
            ],
            bullets: [
              'Sử dụng công cụ tự động cào dữ liệu hàng loạt, tấn công từ chối dịch vụ hoặc khai thác lỗ hổng hạ tầng.',
              'Xóa bỏ ghi nhận tác giả, giấy phép mã nguồn mở hoặc phát tán lại tài nguyên với thông tin sai lệch.',
              'Lợi dụng trang web để chèn mã độc, lừa đảo hoặc thực hiện hành vi vi phạm pháp luật hiện hành.',
            ],
          },
          {
            id: 'tro-choi-ben-thu-ba',
            index: '03',
            heading: 'Tài nguyên của bên thứ ba và miễn trừ bản quyền',
            paragraphs: [
              'Đối với các trò chơi nhúng từ website bên ngoài hoặc liên kết mở tab mới, mọi nội dung, thương hiệu, bản quyền, cơ chế chơi, quảng cáo trong game (nếu có) và tính ổn định thuộc quyền sở hữu và trách nhiệm của tác giả hoặc đơn vị xuất bản gốc.',
              'Game Vô Tri miễn trừ trách nhiệm về bản quyền đối với phần nội dung thuộc bên thứ ba nhưng vẫn tiếp nhận yêu cầu và sẵn sàng gỡ bỏ ngay bất kỳ trò chơi hoặc liên kết nào theo quy trình tại mục Miễn trừ bản quyền & DMCA.',
            ],
          },
          {
            id: 'gioi-han-trach-nhiem',
            index: '04',
            heading: 'Tuyên bố miễn trừ và giới hạn trách nhiệm',
            paragraphs: [
              'Dịch vụ được cung cấp theo nguyên trạng ("nguyên bản") và khả năng sẵn sàng thực tế. Chúng tôi không chịu trách nhiệm đối với việc mất điểm số lưu cục bộ do bạn xóa bộ nhớ trình duyệt, đổi thiết bị hoặc lỗi phần mềm từ trình duyệt.',
              'Hãy nghỉ ngơi hợp lý khi chơi các trò chơi phản xạ có hiệu ứng chuyển động nhanh.',
            ],
          },
        ],
      };

    case 'dmca':
      return {
        id: 'dmca',
        kicker: 'Sở hữu trí tuệ & Miễn trừ trách nhiệm',
        title: 'Miễn trừ bản quyền và DMCA',
        summary:
          'Game Vô Tri áp dụng tuyên bố miễn trừ trách nhiệm đối với bản quyền của các trò chơi được trích dẫn hoặc nhúng từ nguồn bên ngoài, đồng thời tôn trọng quyền tác giả và luôn hỗ trợ gỡ bỏ nội dung nhanh chóng khi có yêu cầu hợp lệ.',
        updatedAt,
        dmcaTemplate: `Tiêu đề: Yêu cầu gỡ bỏ nội dung bản quyền (DMCA) - Game Vô Tri

1. Chủ sở hữu bản quyền / Người được ủy quyền: [Họ tên hoặc Tên công ty]
2. Thông tin liên hệ (Email / SĐT): [Email phản hồi]
3. Tên trò chơi hoặc nội dung yêu cầu gỡ bỏ trên Game Vô Tri: [Tên trò chơi]
4. Đường dẫn URL gốc chứng minh quyền sở hữu: [Link tác phẩm gốc]
5. Nội dung đề nghị xử lý: [Gỡ bỏ liên kết nhúng / Gỡ bỏ hình ảnh / Khác]
6. Tuyên bố thiện chí: Tôi cam đoan tin tưởng một cách thiện chí rằng việc sử dụng nội dung nêu trên chưa được chủ sở hữu bản quyền, đại diện hoặc pháp luật cho phép.
7. Chữ ký điện tử / Họ tên xác nhận: [Họ tên]`,
        sections: [
          {
            id: 'mien-tru-trach-nhiem-ban-quyen',
            index: '01',
            heading: 'Miễn trừ trách nhiệm bản quyền đối với game trích từ bên ngoài',
            paragraphs: [
              'Mọi trò chơi được trích dẫn, giới thiệu hoặc nhúng từ website và kho chia sẻ bên ngoài (như y8.com, scratch.mit.edu, onlinegames.io, madkidgames.com, playpager.com, st.8games.net và các kho mã nguồn công khai trên GitHub) đều thuộc toàn quyền sở hữu trí tuệ, bản quyền và nhãn hiệu của tác giả, nhà phát triển và nhà xuất bản gốc.',
              'Game Vô Tri không tuyên bố quyền sở hữu đối với các sản phẩm trí tuệ của bên thứ ba và được miễn trừ trách nhiệm pháp lý phát sinh từ nội dung, hình ảnh, nhân vật, tên gọi thương hiệu hoặc cơ chế do trang nguồn bên ngoài cung cấp.',
              'Dù áp dụng miễn trừ trách nhiệm, chúng tôi vẫn duy trì cơ chế tiếp nhận phản hồi và có thể ẩn hoặc gỡ bỏ hoàn toàn bất kỳ nội dung, ảnh bìa hay liên kết nhúng nào khi chủ sở hữu bản quyền hoặc tác giả gửi yêu cầu.',
            ],
          },
          {
            id: 'nguyen-tac-nhung',
            index: '02',
            heading: 'Nguyên tắc nhúng và không sao chép game ngoài',
            paragraphs: [
              'Đối với các trò chơi đến từ website bên ngoài, Game Vô Tri chỉ thực hiện nhúng đường dẫn embed công khai do trang gốc hỗ trợ hoặc đặt liên kết mở sang trang nguồn gốc kèm ghi nhận nguồn rõ ràng.',
              'Chúng tôi hoàn toàn không tải về, không sao chép mã nguồn độc quyền, không lưu trữ tệp nhị phân của nhà phát hành thứ ba trên máy chủ và không chỉnh sửa nội dung gốc trong khung nhúng.',
            ],
          },
          {
            id: 'tai-nguyen-ma-nguon-mo',
            index: '03',
            heading: 'Tài nguyên mã nguồn mở và âm thanh',
            paragraphs: [
              'Các mini-game cộng đồng và tệp âm thanh ASMR đều được sử dụng theo giấy phép công khai tương ứng (MIT, CC0, CC BY 4.0, Pixabay Content License) kèm ghi nhận nguồn rõ ràng tại chân trang, trang Kho âm thanh và thẻ trò chơi.',
              'Thương hiệu, biểu trưng nút bấm Game Vô Tri, giao diện người dùng và bộ mini-game tự viết thuộc quyền quản lý của Game Vô Tri.',
            ],
          },
          {
            id: 'quy-trinh-gui-yeu-cau-dmca',
            index: '04',
            heading: 'Vẫn có thể yêu cầu gỡ bỏ nội dung (DMCA / Takedown)',
            paragraphs: [
              `Nếu bạn là chủ sở hữu bản quyền, tác giả hoặc đại diện hợp pháp và muốn yêu cầu gỡ bỏ một trò chơi trích từ bên ngoài, hình ảnh bìa hoặc tệp âm thanh khỏi Game Vô Tri, vui lòng gửi thông báo về ${DMCA_CONTACT_EMAIL} với các thông tin cơ bản sau:`,
            ],
            bullets: [
              'Tên tổ chức, tác giả hoặc người được ủy quyền cùng địa chỉ email liên hệ xác thực.',
              'Tên chính xác hoặc đường dẫn trang trò chơi đang hiển thị trên Game Vô Tri cần gỡ bỏ.',
              'Đường dẫn tới tác phẩm gốc hoặc thông tin chứng minh quyền sở hữu hợp pháp.',
              'Cam kết thiện chí rằng việc hiển thị chưa được chủ sở hữu cho phép (hoặc đề nghị gỡ bỏ của tác giả gốc).',
            ],
          },
          {
            id: 'thoi-gian-xu-ly',
            index: '05',
            heading: 'Thời gian phản hồi và gỡ bỏ nội dung',
            paragraphs: [
              'Ngay sau khi nhận được yêu cầu hợp lệ, chúng tôi sẽ rà soát và tiến hành gỡ bỏ hoặc vô hiệu hóa liên kết nhúng / mục nội dung liên quan trong vòng 24–72 giờ làm việc, đồng thời gửi email xác nhận cho bên yêu cầu.',
            ],
          },
        ],
      };

    case 'content-policy':
      return {
        id: 'content-policy',
        kicker: 'Tiêu chuẩn kiểm duyệt',
        title: 'Chính sách nội dung',
        summary:
          'Mọi trò chơi xuất hiện trong kho Game Vô Tri đều phải đáp ứng tiêu chuẩn an toàn trình duyệt, giải trí lành mạnh, không lừa đảo và tôn trọng trải nghiệm người chơi.',
        updatedAt,
        sections: [
          {
            id: 'tieu-chuan-tuyen-chon',
            index: '01',
            heading: 'Tiêu chuẩn tuyển chọn trò chơi',
            paragraphs: [
              'Danh mục ưu tiên các trò chơi ngắn gọn, dễ làm quen và phù hợp với nhiều lứa tuổi thuộc 6 nhóm trải nghiệm: Vô tri, ASMR, Phản xạ, Trí tuệ, May rủi và 2–4 người chơi trên cùng thiết bị.',
              'Các trò chơi được kiểm tra khả năng chạy trực tiếp trên trình duyệt máy tính và điện thoại mà không yêu cầu plugin lỗi thời.',
            ],
          },
          {
            id: 'noi-dung-khong-chap-nhan',
            index: '02',
            heading: 'Nội dung nghiêm cấm xuất hiện',
            paragraphs: [
              'Chúng tôi không đưa vào danh mục và sẽ lập tức gỡ bỏ nếu phát hiện trò chơi có bất kỳ yếu tố nào sau đây:',
            ],
            bullets: [
              'Mã độc, tập lệnh theo dõi trái phép, chuyển hướng lừa đảo hoặc yêu cầu nạp tiền thật để mở khóa.',
              'Nội dung đồi trụy, bạo lực cực đoan, kích động thù hằn, quấy rối hoặc phân biệt đối xử.',
              'Cờ bạc ăn tiền thật, cá độ trá hình hoặc cơ chế dụ dỗ giao dịch tài chính.',
              'Trò chơi nhúng bị nhà cung cấp gốc chặn hiển thị (X-Frame-Options / CSP) hoặc liên kết hỏng kéo dài.',
            ],
          },
          {
            id: 'kiem-soat-khung-nhung',
            index: '03',
            heading: 'An toàn khung nhúng và hiển thị',
            paragraphs: [
              'Mọi khung nhúng bên ngoài được chạy trong vùng rạp riêng biệt với giới hạn sandbox (allow-scripts, allow-same-origin, allow-forms, allow-pointer-lock, allow-popups) và luôn đi kèm tùy chọn mở trực tiếp tại trang nguồn để người chơi chủ động lựa chọn.',
            ],
          },
          {
            id: 'bao-cao-noi-dung',
            index: '04',
            heading: 'Báo cáo trò chơi lỗi hoặc không phù hợp',
            paragraphs: [
              `Nếu bạn bắt gặp một trò chơi bị lỗi hiển thị, đường dẫn nhúng không hoạt động hoặc chứa nội dung không phù hợp với tiêu chuẩn trên, hãy gửi thông báo kèm tên trò chơi tới ${SITE_CONTACT_EMAIL} để chúng tôi kiểm tra và gỡ bỏ kịp thời.`,
            ],
          },
        ],
      };

    case 'sitemap':
      return {
        id: 'sitemap',
        kicker: 'Cấu trúc toàn trang',
        title: 'Sơ đồ trang (Sitemap)',
        summary: `Danh sách đầy đủ các chuyên mục, trang thông tin, công cụ lớp học, Tools Vô Tri và toàn bộ ${stats.totalGames} trò chơi trên Game Vô Tri.`,
        updatedAt,
        highlights: [
          {label: 'Tổng số trò chơi', value: `${stats.totalGames} trò`},
          {label: 'Mini-game nội bộ', value: `${stats.localGames} trò`},
          {label: 'Game web ngoài', value: `${stats.externalGames} trò`},
          {label: 'Tệp XML', value: '/sitemap.xml'},
        ],
        sections: [
          {
            id: 'trang-chinh',
            index: '01',
            heading: 'Trang chính & Tính năng',
            paragraphs: [
              'Các trang điều hướng chính gồm Trang chủ, Cho lớp học, Yêu thích, Giải đấu 2–4 người và Tools Vô Tri.',
            ],
          },
          {
            id: 'tai-lieu-chinh-sach',
            index: '02',
            heading: 'Tài liệu, Chính sách & Thông tin',
            paragraphs: [
              'Các trang giới thiệu nền tảng, câu hỏi thường gặp, chính sách bảo mật, điều khoản dịch vụ, miễn trừ bản quyền & DMCA và chính sách nội dung.',
            ],
          },
          {
            id: 'danh-muc-tro-choi',
            index: '03',
            heading: 'Danh sách trò chơi theo thể loại',
            paragraphs: [
              `Toàn bộ ${stats.totalGames} trò chơi được phân loại rõ theo từng thể loại để tìm kiếm và mở trực tiếp.`,
            ],
          },
        ],
      };
  }
}
