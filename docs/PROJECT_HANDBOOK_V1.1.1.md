PROJECT HANDBOOK — HỆ THỐNG QUẢN LÝ NHÀ TRỌ
PHẦN 1 — PROJECT FOUNDATION & SYSTEM ARCHITECTURE
Boarding House Management System
Hệ thống quản lý nhà trọ
Baseline V1.1.1
Full-stack Web Application
React + Express + MongoDB

**Trạng thái:** Đặc tả thống nhất để triển khai V1
**Nguồn sự thật:** Tài liệu này là Project Handbook chính thức. Mọi AI_CONTEXT hoặc ghi chú module chỉ được tóm tắt, không được tạo quy tắc trái với tài liệu này.
**Nguyên tắc thay đổi:** Mọi thay đổi ảnh hưởng schema, API, nghiệp vụ hoặc quyền phải được Tech Lead duyệt và cập nhật tại đây trước khi code.


## Mục lục

1. Project Foundation & System Architecture
2. Business Requirements & Business Rules
3. Database Design
4. Backend Architecture & API Contract
5. Frontend Architecture
6. Business Workflows
7. Calculation & Data Consistency
8. Infrastructure & Deployment
9. Repository Structure
10. Team Task Assignment
11. Git Workflow & Development Rules
12. Testing, Integration & Quality Control
13. Development Roadmap
14. Defense Handbook
15. README, Demo & Submission
16. Các quyết định bổ sung và giới hạn V1

Tài liệu đi kèm: `AI_CONTEXT.md` là bản context rút gọn cho AI; không thay thế Handbook.

> Mục lục tóm tắt theo phần; số mục chi tiết được đánh liên tục trong nội dung.

Thuộc tính
Nội dung
Môn học
Lập trình Web
Loại dự án
Ứng dụng Web Full-stack
Quy mô nhóm
6 thành viên
Frontend
React + Vite + TypeScript
Backend
Node.js + Express + TypeScript
Database
MongoDB
File Storage
Cloudinary
Quản lý mã nguồn
Git + GitHub
Định hướng
Hoàn thiện nghiệp vụ, dễ tích hợp, dễ kiểm thử và bảo vệ vấn đáp

1. Project Overview — Tổng quan dự án
1.1. Bài toán thực tế
Việc quản lý nhà trọ không chỉ dừng ở việc lưu danh sách phòng và giá thuê. Người quản lý còn phải theo dõi tình trạng phòng, người thuê, hợp đồng, chỉ số điện nước, hóa đơn định kỳ, thanh toán và các vấn đề phát sinh trong quá trình sử dụng phòng.
Nếu các công việc này được thực hiện bằng sổ sách hoặc bảng tính riêng lẻ, dữ liệu dễ bị phân tán và khó kiểm soát tính nhất quán. Ví dụ:
Một phòng đã có người thuê nhưng vẫn bị đánh dấu là phòng trống.
Một hợp đồng mới được tạo trong khi hợp đồng cũ vẫn còn hiệu lực.
Chỉ số điện nước tháng mới thấp hơn tháng trước nhưng hệ thống vẫn cho phép lập hóa đơn.
Một hóa đơn bị tạo hai lần cho cùng một phòng trong cùng kỳ.
Người thuê có thể truy cập hóa đơn của phòng khác bằng cách thay ID trên URL hoặc request API.
Dự án xây dựng một hệ thống Web tập trung để quản lý các nghiệp vụ trên, đồng thời cung cấp giao diện riêng cho chủ nhà và người thuê.
1.2. Mục tiêu hệ thống
Mục tiêu chính:
Số hóa thông tin nhà trọ, phòng và người thuê.
Quản lý vòng đời hợp đồng thuê phòng.
Ghi nhận chỉ số điện nước và tự động tính hóa đơn hàng tháng.
Theo dõi trạng thái thanh toán và công nợ.
Tiếp nhận và quản lý yêu cầu sửa chữa, bảo trì.
Cung cấp dashboard thống kê phục vụ quản lý.
Cho phép khách chưa đăng nhập tìm kiếm phòng trống và gửi yêu cầu liên hệ.
Mục tiêu kỹ thuật:
Tổ chức hệ thống theo mô hình Client–Server.
Phân tách giao diện, xử lý nghiệp vụ và truy cập dữ liệu.
Xây dựng REST API có kiểm soát xác thực và phân quyền.
Đảm bảo dữ liệu nghiệp vụ quan trọng không bị sai lệch do thao tác đồng thời hoặc request không hợp lệ.
Có thể triển khai lên môi trường Internet để trình diễn.
1.3. Đối tượng sử dụng và vai trò
Hệ thống có ba vai trò chính:
Vai trò
Mục đích
Quyền hạn chính
Guest
Khách đang tìm phòng
Xem phòng trống, lọc phòng, gửi thông tin liên hệ
Owner
Chủ nhà/người quản lý
Quản lý nhà, phòng, hợp đồng, điện nước, hóa đơn, thanh toán, bảo trì và thống kê
Tenant
Người thuê phòng
Xem phòng, hợp đồng, hóa đơn của mình; gửi và theo dõi yêu cầu bảo trì

Nguyên tắc phân quyền quan trọng:
Guest không được truy cập dữ liệu nội bộ.
Tenant chỉ được truy cập dữ liệu thuộc hợp đồng/phòng của mình.
Owner chỉ được quản lý tài nguyên thuộc quyền sở hữu hoặc phạm vi quản lý của mình.
Việc ẩn nút trên giao diện không được xem là cơ chế bảo mật. Backend phải kiểm tra quyền trên từng request.
Lưu ý: đề bài có yêu cầu nhóm vai trò Guest, Owner và Tenant. Trong thiết kế, Guest là trạng thái người dùng chưa đăng nhập, không nhất thiết phải có tài khoản riêng trong Database.
1.4. Phạm vi chức năng
CORE FEATURES — PHẠM VI CHÍNH
Module
Chức năng
Authentication
Đăng nhập, xác thực JWT, phân quyền
Property Management
Quản lý nhà trọ và thông tin cơ sở
Room Management
Quản lý phòng, giá thuê, diện tích, trạng thái
Contract Management
Tạo, theo dõi và kết thúc hợp đồng
Meter Reading
Ghi nhận chỉ số điện, nước theo kỳ
Billing
Tạo hóa đơn, tính tiền và quản lý trạng thái
Payment
Ghi nhận thanh toán, lịch sử thanh toán
Maintenance
Gửi và xử lý yêu cầu sửa chữa
Tenant Portal
Khu vực dành cho người thuê
Public Room Listing
Danh sách phòng trống dành cho Guest
Dashboard
Thống kê doanh thu, phòng trống, phòng quá hạn

Phạm vi nâng cao (chỉ triển khai sau khi chức năng chính ổn định):
Xuất hóa đơn PDF.
Biểu đồ doanh thu 12 tháng.
Nhắc hóa đơn qua email.
Tính tiền điện theo bậc.
Tối ưu giao diện và hiệu ứng chuyển động.
Không đưa các tính năng nâng cao vào giai đoạn đầu. Chúng không được phép làm chậm việc hoàn thành các luồng nghiệp vụ bắt buộc.
1.5. Những gì không nằm trong phạm vi V1
Để tránh mở rộng dự án ngoài khả năng kiểm soát, phiên bản V1 không xây dựng:
Cổng thanh toán trực tuyến thực tế.
Tích hợp ngân hàng hoặc tự động đối soát giao dịch.
Ứng dụng di động native.
Hệ thống kế toán doanh nghiệp.
Nhiều cấp quản trị phức tạp ngoài ba vai trò đã xác định.
Kiến trúc microservices.
AI chatbot hoặc hệ thống tìm kiếm ngữ nghĩa.
Đây là quyết định có chủ đích: dự án cần thể hiện tốt năng lực xây dựng ứng dụng Web có nghiệp vụ thực tế, không phải số lượng công nghệ được sử dụng.
2. System Architecture — Kiến trúc tổng thể
2.1. Mô hình kiến trúc được lựa chọn
Đã chốt
Client–Server Architecture kết hợp Modular Monolith
Hệ thống được chia thành ba khu vực chính:
Frontend — nơi người dùng tương tác.
Backend — nơi xử lý nghiệp vụ, xác thực và phân quyền.
Database & External Storage — nơi lưu trữ dữ liệu và hình ảnh.
Backend sử dụng mô hình Modular Monolith: một ứng dụng Express thống nhất, bên trong chia thành các module nghiệp vụ độc lập tương đối. Không tách mỗi module thành một server riêng.
Lý do:
Quy mô dự án và nhóm 6 người chưa cần microservices.
Các nghiệp vụ có quan hệ chặt chẽ, ví dụ hợp đồng ảnh hưởng đến trạng thái phòng, hóa đơn và người thuê.
Một backend thống nhất giúp giảm chi phí triển khai, giao tiếp và debug.
Vẫn có thể chia việc theo module và kiểm soát ranh giới code.
2.2. Sơ đồ kiến trúc
USER INTERFACE
Guest · Owner · Tenant
React + TypeScript + Tailwind CSS
Pages · Components · Forms · Router · State
HTTP / JSON — REST API
BACKEND APPLICATION
Node.js + Express + TypeScript
Authentication & Authorization
Property & Room
Contract Management
Meter Reading & Billing
Payment Management
Maintenance
Dashboard & Statistics
Middleware · Validation · Error Handler
JWT · Role/Resource Authorization · Zod
Mongoose ODM
MongoDB Atlas
Users · Rooms · Contracts · Invoices · ...
Cloudinary
Room photos · Maintenance photos
Sơ đồ trên thể hiện kiến trúc logic. Khi triển khai thực tế, frontend và backend có thể nằm trên hai nền tảng hosting khác nhau nhưng vẫn giao tiếp thông qua HTTP.
2.3. Vai trò của từng tầng
Tầng
Trách nhiệm
Không nên làm
Presentation Layer
Hiển thị UI, nhận input, hiển thị kết quả
Tự tính toán nghiệp vụ quan trọng
Routing Layer (FE)
Điều hướng trang, kiểm tra trạng thái đăng nhập ở mức giao diện
Thay thế phân quyền backend
API Layer (FE)
Gửi request, nhận response, xử lý lỗi giao tiếp
Chứa quy tắc tính hóa đơn
Routing Layer (BE)
Khai báo endpoint, gắn middleware và controller
Chứa toàn bộ logic nghiệp vụ
Controller Layer
Nhận request, lấy input, gọi service, trả response
Truy vấn Database và xử lý mọi logic phức tạp
Service Layer
Xử lý nghiệp vụ, kiểm tra điều kiện, phối hợp nhiều dữ liệu
Phụ thuộc vào giao diện frontend
Model/Data Layer
Định nghĩa schema, truy vấn MongoDB
Tự quyết định quyền của người dùng
Middleware Layer
Xác thực, phân quyền, validate, xử lý lỗi
Thực hiện nghiệp vụ đặc thù của từng module
External Storage
Lưu trữ hình ảnh và trả URL
Lưu file ảnh trực tiếp trong MongoDB

Nguyên tắc quan trọng: Backend là nơi có thẩm quyền quyết định kết quả nghiệp vụ. Frontend chỉ hỗ trợ người dùng nhập liệu và trình bày kết quả.
Ví dụ: frontend có thể hiển thị công thức tiền điện để người dùng hiểu cách tính, nhưng số tiền hóa đơn cuối cùng phải do backend tính. Không nhận totalAmount do frontend gửi lên làm kết quả đáng tin cậy.
2.4. Luồng giao tiếp tổng quát
Một request điển hình:
Người dùng thao tác trên giao diện React.
Component gọi hàm API tương ứng.
Axios gửi HTTP request đến Express.
Backend chạy các middleware cần thiết:
Kiểm tra request có hợp lệ không.
Kiểm tra JWT nếu endpoint yêu cầu đăng nhập.
Kiểm tra vai trò và quyền truy cập tài nguyên.
Router chuyển request đến Controller.
Controller gọi Service xử lý nghiệp vụ.
Service truy vấn hoặc cập nhật dữ liệu thông qua Model/Mongoose.
Backend trả JSON response cùng HTTP status phù hợp.
Frontend cập nhật trạng thái và hiển thị kết quả.
Ví dụ: Owner tạo hợp đồng cho một phòng. Backend phải kiểm tra phòng có thuộc quyền quản lý của Owner không, phòng có hợp đồng đang hoạt động không, người thuê có hợp lệ không. Chỉ khi toàn bộ điều kiện được đáp ứng, hợp đồng mới được tạo và trạng thái phòng mới được cập nhật.
3. Technology Stack — Công nghệ và lý do lựa chọn
Đây là stack thống nhất cho dự án V1. Những thư viện chưa cần thiết sẽ không được thêm chỉ vì chúng phổ biến.
3.1. Frontend
Công nghệ
Vai trò
Lý do lựa chọn
React
UI Library
Đề bài yêu cầu React; phù hợp giao diện nhiều trang và component tái sử dụng
Vite
Build Tool / Dev Server
Khởi tạo nhanh, cấu hình đơn giản, phù hợp React SPA
TypeScript
Ngôn ngữ
Kiểm tra kiểu dữ liệu khi phát triển, giảm lỗi sai cấu trúc object và API
React Router
Routing
Đáp ứng yêu cầu nested route, dynamic route, protected route và 404
Tailwind CSS
Styling
Tốc độ phát triển giao diện nhanh, thống nhất cách tổ chức CSS
Axios
HTTP Client
Tập trung cấu hình API base URL, token và xử lý response/error
Redux Toolkit
Global State
Đáp ứng yêu cầu Redux Toolkit, quản lý state dùng chung có cấu trúc
Context API
Shared Context
Đáp ứng yêu cầu Context API; dùng cho Auth/Theme ở phạm vi phù hợp
Lucide React
Icons
Bộ icon đồng nhất, nhẹ và dễ sử dụng
Recharts
Charts
Hiển thị thống kê doanh thu khi triển khai dashboard
Radix UI
UI Primitives
Cung cấp nền tảng cho Dialog, Dropdown, Tooltip và một số thành phần tương tác cần accessibility

Quyết định về Next.js: Không dùng Next.js cho dự án này.
Next.js là framework tốt, nhưng đề bài yêu cầu React Router. Dùng Next App Router rồi cài thêm React Router sẽ tạo hai cơ chế định tuyến không cần thiết. Dự án chủ yếu là dashboard, bảng dữ liệu và biểu mẫu quản lý; lợi ích SEO và Server-side Rendering không đủ lớn để bù chi phí phức tạp tăng thêm.
Vì vậy, React + Vite là lựa chọn trực tiếp và ít rủi ro hơn.
3.2. Backend
Công nghệ
Vai trò
Lý do lựa chọn
Node.js
Runtime
Chạy JavaScript/TypeScript phía server
Express.js
Backend Framework
Đề bài yêu cầu Express; phù hợp xây dựng REST API
TypeScript
Ngôn ngữ
Đồng bộ với frontend, kiểm tra kiểu dữ liệu trong quá trình phát triển
Mongoose
ODM
Định nghĩa schema, model, validation cơ bản và thao tác MongoDB
Zod
Schema Validation
Kiểm tra dữ liệu đầu vào ở runtime, hỗ trợ TypeScript
JWT
Authentication Token
Xác thực request sau đăng nhập
bcrypt
Password Hashing
Băm mật khẩu trước khi lưu vào Database
Multer
File Upload Middleware
Tiếp nhận ảnh từ request multipart/form-data
file-type
File Signature Detection
Kiểm tra định dạng thực tế của file bằng magic bytes
Helmet
Security Middleware
Thiết lập một số HTTP security headers
CORS
Cross-Origin Policy
Cho phép frontend trên domain khác gọi API backend

Vì sao không dùng FastAPI?
FastAPI rất phù hợp khi backend gắn với Python, đặc biệt trong các dự án AI/ML. Nhưng đây là bài tập Web có yêu cầu Express. Dùng FastAPI sẽ không đáp ứng đúng stack bắt buộc của giảng viên.
Ngoài ra, Node.js + Express + TypeScript cho phép frontend và backend dùng chung hệ sinh thái ngôn ngữ, giảm việc phải chuyển đổi cách tổ chức kiểu dữ liệu giữa hai bên.
3.3. Database và File Storage
Công nghệ
Vai trò
Lý do lựa chọn
MongoDB
Database
Được đề bài yêu cầu; lưu dữ liệu dạng document, hỗ trợ truy vấn và aggregation
MongoDB Atlas
Cloud Database
Không phải tự quản lý máy chủ MongoDB khi triển khai
Cloudinary
Image Storage
Lưu ảnh bên ngoài Database, có URL để frontend hiển thị
Mongoose
Data Access
Quản lý schema, quan hệ tham chiếu và thao tác dữ liệu

Phân biệt MongoDB, SQL và Qdrant:
SQL (ví dụ PostgreSQL): lưu dữ liệu dạng bảng, quan hệ và ràng buộc giữa bảng. Với nghiệp vụ nhà trọ, SQL thực tế là lựa chọn rất đáng cân nhắc vì hợp đồng, phòng, hóa đơn và thanh toán có quan hệ chặt chẽ.
MongoDB: lưu dữ liệu dạng document trong collection. Có thể dùng reference giữa các collection, aggregation và transaction. Dự án sử dụng MongoDB vì yêu cầu môn học.
Qdrant: cơ sở dữ liệu vector, phục vụ tìm kiếm tương đồng ngữ nghĩa trên embedding. Dự án quản lý nhà trọ không có nhu cầu cốt lõi này nên không sử dụng.
Quy tắc lưu ảnh:
Ảnh không được lưu trực tiếp thành binary trong MongoDB. Backend nhận ảnh qua Multer, upload lên Cloudinary, sau đó lưu URL và metadata cần thiết vào MongoDB. Cần xử lý trường hợp upload thành công nhưng lưu Database thất bại để tránh ảnh thừa không còn được tham chiếu.
3.4. Development & Deployment
Công cụ
Vai trò
Lý do lựa chọn
Git
Version Control
Quản lý lịch sử thay đổi
GitHub
Remote Repository
Chia sẻ mã nguồn, branch và Pull Request
Postman
API Testing
Kiểm thử endpoint độc lập với frontend
MongoDB Compass
Database GUI
Quan sát document, collection và truy vấn
Figma
UI Planning
Phác thảo giao diện trước khi triển khai
Vercel
Frontend Hosting
Triển khai ứng dụng React
Render
Backend Hosting
Triển khai Express API
Docker
Không sử dụng V1
Không bắt buộc theo đề bài, chưa đem lại lợi ích đủ lớn so với công sức cấu hình

Mô hình triển khai:
Frontend: Vercel.
Backend: Render.
Database: MongoDB Atlas.
Ảnh: Cloudinary.
Source code: GitHub.
Trong giai đoạn phát triển, tất cả vẫn chạy local. Chỉ triển khai cloud khi các chức năng cốt lõi đã hoạt động ổn định.
Lưu ý: gói miễn phí của nền tảng hosting có thể thay đổi giới hạn và hành vi sleep/cold start. Không được phụ thuộc vào việc backend luôn phản hồi tức thời trong buổi demo; cần kiểm tra deployment trước ngày bảo vệ và giữ phương án chạy local.
4. Baseline Decision Register — Bảng quyết định thống nhất
Đây là bảng tra cứu nhanh. Thành viên không tự thay đổi các lựa chọn này trong lúc code nếu chưa trao đổi với người phụ trách kiến trúc.
Hạng mục
Quyết định V1
Trạng thái
Project type
Full-stack Web Application
Chốt
Architecture
Client–Server + Modular Monolith
Chốt
Frontend framework
React
Chốt
Build tool
Vite
Chốt
Frontend language
TypeScript
Chốt
Backend framework
Express.js
Chốt
Backend language
TypeScript
Chốt
Routing
React Router
Chốt
CSS
Tailwind CSS
Chốt
Global state
Context API + Redux Toolkit
Chốt
HTTP client
Axios
Chốt
Database
MongoDB
Chốt
ODM
Mongoose
Chốt
Validation
Zod
Chốt
Authentication
JWT
Chốt
Password hashing
bcrypt
Chốt
Image storage
Cloudinary
Chốt
API architecture
REST API
Chốt
API testing
Postman
Chốt
Source control
Git + GitHub
Chốt
Frontend deployment
Vercel
Chốt
Backend deployment
Render
Chốt
Database hosting
MongoDB Atlas
Chốt
Containerization
Không dùng Docker V1
Chốt
Microservices
Không sử dụng
Chốt
Next.js
Không sử dụng
Chốt
FastAPI
Không sử dụng
Chốt
Qdrant
Không sử dụng
Chốt
Frontend form validation
React Hook Form + Zod + @hookform/resolvers
Chốt
Backend validation
Zod tại mọi boundary nhận dữ liệu
Chốt
JWT storage
localStorage; chấp nhận trade-off XSS của V1
Chốt
Timezone nghiệp vụ
Asia/Ho_Chi_Minh; lưu timestamp UTC
Chốt
MeterReading unique key
{ contractId: 1, period: 1 }
Chốt
Contract price snapshot
rentPrice, electricityUnitPrice, waterUnitPrice, serviceFee
Chốt
Room status
Trạng thái dẫn xuất/denormalized từ Contract ACTIVE
Chốt
Upload V1
JPEG/PNG/WebP; tối đa 5 MB/ảnh, 5 ảnh/request
Chốt
Rate limit
Login và Contact Request có giới hạn cơ bản
Chốt

Quy tắc thay đổi quyết định: Nếu một thành viên muốn thay đổi công nghệ, thư viện hoặc cách tổ chức dữ liệu, người đó phải nêu rõ:
Vấn đề cụ thể của phương án hiện tại.
Lợi ích của phương án thay thế.
Ảnh hưởng đến các module khác.
Công sức sửa đổi và tích hợp.
Khả năng đáp ứng yêu cầu môn học.
Không tự ý đổi stack giữa chừng chỉ vì AI đề xuất một công nghệ khác.
5. Ràng buộc cần lưu ý ngay từ đầu
Yêu cầu bắt buộc của đề bài. Không được vì chọn công nghệ mới hoặc cách tổ chức thuận tiện hơn mà bỏ mất những tiêu chí giảng viên sẽ kiểm tra, đặc biệt:
Tối thiểu 15 reusable components.
Tối thiểu 2 custom hooks.
React Router với nested routes, Outlet, dynamic routes và protected routes.
Context API và Redux Toolkit.
Express Router, REST API và centralized error middleware.
MongoDB tối thiểu 4 collections có quan hệ.
Aggregation pipeline cho thống kê.
JWT, bcrypt, tối thiểu 2 role và authorization middleware.
Các yêu cầu này sẽ được gắn với module và tiêu chí nghiệm thu cụ thể ở phần sau, không chỉ liệt kê cho có.
PHẦN 2 — BUSINESS REQUIREMENTS & BUSINESS RULES
6. Mô hình nghiệp vụ tổng thể
6.1. Các thực thể nghiệp vụ
Hệ thống xoay quanh các thực thể sau:
Thực thể
Ý nghĩa
Quan hệ chính
User
Tài khoản người dùng
Có vai trò Owner hoặc Tenant
Property
Một nhà/cơ sở cho thuê
Thuộc một Owner
Room
Một phòng thuộc cơ sở
Thuộc một Property
Contract
Hợp đồng thuê phòng
Gắn với một Room và một Tenant
MeterReading
Bản ghi chỉ số điện nước
Gắn với một Room và kỳ ghi nhận
Invoice
Hóa đơn tiền phòng theo tháng
Gắn với Room và Contract
Payment
Giao dịch ghi nhận thanh toán
Gắn với một Invoice
MaintenanceRequest
Yêu cầu sửa chữa
Gắn với Room và Tenant
ContactRequest
Yêu cầu liên hệ của khách
Gắn với Room và thông tin Guest

Đây là mô hình dữ liệu logic. Cách triển khai thành collection MongoDB sẽ được quy định ở Phần 3.
6.2. Quan hệ giữa các thực thể
Một Owner có thể quản lý nhiều Property.
Một Property có nhiều Room.
Một Room có thể có nhiều Contract trong lịch sử, nhưng chỉ có tối đa một Contract đang hoạt động tại một thời điểm.
Một Tenant có thể thuê nhiều phòng ở các thời điểm khác nhau, nhưng không được có hai hợp đồng đang hoạt động cho cùng một phòng.
Một Room có thể có nhiều MeterReading và Invoice theo từng tháng.
Một Invoice có tối đa một Payment trong V1.
Một Tenant có thể gửi nhiều MaintenanceRequest trong quá trình thuê.
Guest có thể gửi ContactRequest mà không cần tài khoản.
6.3. Quyết định về vòng đời dữ liệu
Chốt V1
Không xóa cứng Contract đã kết thúc. Giữ lịch sử để tra cứu.
Không xóa cứng Invoice đã phát hành. Hóa đơn là dữ liệu lịch sử.
Room không có hợp đồng hoạt động thì có thể trở thành phòng trống.
Kết thúc Contract sẽ giải phóng Room, trừ khi có trạng thái khóa phòng riêng được bổ sung ở phiên bản sau.
Không cho phép xóa Property nếu vẫn còn hợp đồng đang hoạt động.
Không cho phép xóa Room nếu còn hợp đồng đang hoạt động hoặc hóa đơn lịch sử cần bảo toàn.
Không cho phép sửa trực tiếp số tiền của hóa đơn đã phát hành. V1 chưa hỗ trợ điều chỉnh hóa đơn; nếu sai, Owner cần xử lý theo quy trình hủy và phát hành lại được kiểm soát. Tuy nhiên, để tránh mở rộng phạm vi, chức năng hủy/phát hành lại chưa đưa vào giao diện V1.
7. Role & Permission — Phân quyền
7.1. Ma trận quyền
Chức năng
Guest
Owner
Tenant
Xem danh sách phòng trống công khai
Có
Có
Có
Lọc phòng theo giá/diện tích
Có
Có
Có
Gửi yêu cầu liên hệ
Có
Không
Không
Xem dashboard quản lý
Không
Có
Không
Quản lý Property
Không
Có
Không
Quản lý Room
Không
Có
Không
Tạo/kết thúc Contract
Không
Có
Không
Ghi chỉ số điện nước
Không
Có
Không
Tạo Invoice
Không
Có
Không
Xem Invoice của phòng mình
Không
Không
Có
Ghi nhận thanh toán
Không
Có
Không
Gửi yêu cầu bảo trì
Không
Không
Có
Theo dõi bảo trì
Không
Quản lý tất cả trong phạm vi
Chỉ yêu cầu của mình
Quản lý người dùng
Không
Trong phạm vi nghiệp vụ được phép
Không

7.2. Phân quyền theo tài nguyên (Resource-level Authorization)
Phân quyền không chỉ dựa trên Role.
Ví dụ: hai Owner đều có vai trò OWNER, nhưng Owner A không được truy cập Property của Owner B.
Vì vậy, backend phải kiểm tra đồng thời:
Người dùng đã đăng nhập chưa?
Người dùng có đúng Role không?
Tài nguyên đang truy cập có thuộc quyền quản lý của người dùng không?
Nếu là Tenant, tài nguyên có liên quan đến hợp đồng/phòng của Tenant đó không?
Ví dụ request:
GET /api/v1/invoices/675abc123
Authorization: Bearer <token>
Backend không được chỉ tìm Invoice theo ID. Phải xác minh Invoice thuộc Room có Contract liên quan đến Tenant đang đăng nhập.
Nếu Invoice tồn tại nhưng thuộc người khác, trả 403 Forbidden. Không để frontend tự kiểm tra thay backend.
8. Business Rules — Quy tắc nghiệp vụ chi tiết
8.1. Property Management
Một Owner được tạo nhiều Property.
Property bắt buộc có tên và địa chỉ.
Chỉ Owner sở hữu Property mới được sửa hoặc xóa Property.
Không xóa Property nếu còn Contract đang hoạt động.
Property có thể chứa nhiều Room.
Khi xóa Property, các Room và dữ liệu lịch sử liên quan phải được bảo toàn hoặc xử lý theo quy trình rõ ràng. V1 chọn không hỗ trợ xóa Property đã có dữ liệu nghiệp vụ.
8.2. Room Management
Mỗi Room có các thông tin cơ bản:
Tên/mã phòng.
Property chứa phòng.
Diện tích.
Giá thuê.
Giá điện trên mỗi kWh.
Giá nước trên mỗi đơn vị đo.
Phí dịch vụ cố định hàng tháng.
Trạng thái phòng.
Trạng thái phòng V1:
Status
Ý nghĩa
AVAILABLE
Phòng trống, có thể tạo hợp đồng
OCCUPIED
Phòng đang có hợp đồng hoạt động

Không lưu trạng thái phòng theo kiểu cho phép người dùng tùy ý nhập. Trạng thái này phải được cập nhật theo nghiệp vụ hợp đồng.
Tạo Contract thành công → Room chuyển OCCUPIED.
Kết thúc Contract thành công → Room chuyển AVAILABLE.
Không tạo Contract cho Room đang OCCUPIED.
Không cho phép Guest nhìn thấy phòng OCCUPIED trong danh sách phòng trống.
Room.status là dữ liệu dẫn xuất/denormalized để truy vấn nhanh; Contract ACTIVE mới là nguồn sự thật nghiệp vụ. Mọi thao tác tạo/kết thúc Contract phải cập nhật Room.status trong cùng transaction. MaintenanceRequest không làm thay đổi Room.status trong V1: phòng đang có người thuê vẫn là OCCUPIED dù có yêu cầu bảo trì NEW hoặc PROCESSING. V1 không có trạng thái Room.MAINTENANCE và không tự khóa phòng vì yêu cầu bảo trì.
8.3. Contract Management
Contract gồm:
Room.
Tenant.
Ngày bắt đầu.
Ngày kết thúc dự kiến (có thể để trống nếu hợp đồng không xác định trước).
Giá thuê tại thời điểm ký.
Tiền đặt cọc.
Ghi chú.
Trạng thái.
Trạng thái:
ACTIVE: hợp đồng đang có hiệu lực.
ENDED: hợp đồng đã kết thúc.
Quy tắc:
Một Room chỉ có tối đa một Contract ACTIVE.
Không tạo Contract nếu Room không thuộc Owner đang thao tác.
Không tạo Contract nếu Room đã OCCUPIED.
Toàn bộ giá áp dụng cho hợp đồng được chụp tại Contract: rentPrice, electricityUnitPrice, waterUnitPrice và serviceFee. Invoice phải lấy giá từ Contract snapshot, không lấy giá hiện tại của Room.
Kết thúc Contract phải cập nhật trạng thái hợp đồng và phòng trong cùng một transaction.
Không xóa Contract đã kết thúc.
Contract đã kết thúc không được kích hoạt lại bằng cách sửa trạng thái trực tiếp. Nếu thuê lại, tạo Contract mới.
expectedEndDate chỉ mang ý nghĩa dự kiến; hệ thống không tự động kết thúc hợp đồng. Owner thực hiện thao tác kết thúc và Backend ghi actualEndDate.
Lưu ý về dữ liệu: các mức giá trong Contract là snapshot tại thời điểm ký. Nếu Owner sửa giá trong Room, hợp đồng đang chạy và hóa đơn tương lai của hợp đồng đó không tự động đổi theo. V1 không hỗ trợ điều chỉnh giá giữa kỳ trên Contract đang ACTIVE; nếu cần mức giá mới, phải kết thúc hợp đồng cũ và tạo hợp đồng mới theo nghiệp vụ.
8.4. Meter Reading
Mỗi tháng, Owner nhập chỉ số điện và nước hiện tại.
Ví dụ:
Kỳ
Điện cũ
Điện mới
Nước cũ
Nước mới
Tháng 10
120
180
35
42
Tháng 11
180
245
42
48

Quy tắc:
Chỉ số mới phải lớn hơn hoặc bằng chỉ số cũ.
Chỉ số mới không được âm.
Trong cùng một Contract, chỉ có một MeterReading cho mỗi kỳ; mỗi Contract có đúng một BASELINE. Không dùng Room làm khóa duy nhất cho BASELINE vì một phòng có thể được thuê bởi nhiều Tenant qua nhiều Contract khác nhau.
Không tạo hóa đơn nếu dữ liệu chỉ số không hợp lệ.
Chỉ Owner quản lý Property chứa Room mới được ghi chỉ số. MeterReading MONTHLY phải gắn với Contract ACTIVE của Room tại kỳ đó; không cho ghi chỉ số cho Contract đã ENDED.
V1 sử dụng kỳ tháng theo định dạng YYYY-MM. Kỳ tháng và dueDate được hiểu theo lịch Việt Nam (`Asia/Ho_Chi_Minh`); timestamp lưu UTC.
Nếu chưa có chỉ số kỳ trước, hệ thống cần một chỉ số gốc (initial reading) để bắt đầu tính toán.
8.5. Invoice & Billing
Một Invoice được lập cho một Room trong một kỳ tháng.
Công thức:

Total=Rent+Electricity+Water+Service
Trong đó:

Electricity=(Enew-Eold)Pe

Water=(Wnew-Wold)Pw
E_new, E_old: chỉ số điện mới và cũ.
W_new, W_old: chỉ số nước mới và cũ.
P_e: đơn giá điện.
P_w: đơn giá nước.
Các mức giá sử dụng để tính hóa đơn được lấy từ snapshot của Contract (rentPrice, electricityUnitPrice, waterUnitPrice, serviceFee), sau đó tiếp tục lưu vào Invoice tại thời điểm phát hành. Không lấy giá hiện tại của Room khi lập hoặc xem lại hóa đơn cũ.
Quy tắc:
Một Room chỉ có tối đa một Invoice cho một kỳ.
Chỉ phát hành Invoice khi có MeterReading hợp lệ.
Invoice phải gắn với Contract bao phủ trọn kỳ tháng: startDate không muộn hơn ngày đầu tháng và actualEndDate không sớm hơn ngày cuối tháng (nếu Contract đã kết thúc). Contract chưa kết thúc được xem là còn hiệu lực đến hiện tại; không phát hành hóa đơn cho kỳ tương lai.
Tổng tiền được tính tại Backend.
Frontend không được tự quyết định totalAmount.
Sau khi phát hành, các dòng tiền của Invoice không được sửa trực tiếp.
Invoice có trạng thái UNPAID hoặc PAID.
Invoice quá hạn được xác định bằng dueDate < currentDate và trạng thái UNPAID, không cần lưu trạng thái OVERDUE riêng.
8.6. Payment
V1 chỉ hỗ trợ ghi nhận thanh toán toàn bộ hóa đơn.
Owner xác nhận đã nhận đủ tiền.
Tenant chỉ xem trạng thái thanh toán.
Một Invoice chỉ có một Payment.
Không hỗ trợ thanh toán một phần.
Không tích hợp ngân hàng hoặc cổng thanh toán trực tuyến.
Khi ghi nhận Payment thành công, Invoice chuyển PAID.
Không cho phép ghi nhận thanh toán lần hai cho Invoice đã PAID.
Lý do: đề bài yêu cầu quản lý trạng thái thanh toán, không yêu cầu tích hợp giao dịch thật. Tách ghi nhận thanh toán khỏi thanh toán trực tuyến giúp giảm đáng kể độ phức tạp và vẫn đáp ứng nghiệp vụ.
8.7. Maintenance Request
Tenant có thể tạo yêu cầu bảo trì cho phòng đang thuê.
Trạng thái:
NEW → PROCESSING → DONE
Tenant chỉ tạo yêu cầu cho Room thuộc Contract ACTIVE của mình.
Tenant chỉ xem yêu cầu của mình.
Owner chỉ xử lý yêu cầu thuộc Property mình quản lý.
Tenant không được tự chuyển trạng thái sang DONE.
Tài khoản Tenant chỉ được tạo bởi Owner; không có public registration. Tenant chỉ tạo MaintenanceRequest khi đang có Contract ACTIVE cho Room đó. Sau khi Contract kết thúc, Tenant vẫn được xem hợp đồng và hóa đơn lịch sử thuộc tenantId của mình, nhưng không được tạo yêu cầu bảo trì mới cho phòng đã hết hợp đồng. Nếu User.isActive = false, người dùng không được đăng nhập.
Owner được cập nhật trạng thái và ghi chú xử lý.
Ảnh minh họa được lưu trên Cloudinary, MongoDB chỉ lưu URL và metadata.
8.8. Contact Request
Guest có thể gửi yêu cầu liên hệ về một phòng.
Thông tin tối thiểu:
Họ tên.
Số điện thoại.
Email (không bắt buộc).
Room được quan tâm.
Nội dung liên hệ.
Guest không cần đăng nhập. Backend phải kiểm tra Room còn AVAILABLE tại thời điểm tiếp nhận.
Owner có thể xem các yêu cầu liên hệ thuộc Property của mình. V1 cho phép Guest gửi nhiều yêu cầu liên hệ, kể cả cùng số điện thoại và Room; không deduplicate cứng theo phone + room. Chống spam bằng rate limit ở API.
PHẦN 3 — DATABASE DESIGN
9. Nguyên tắc thiết kế Database
Dự án sử dụng MongoDB với Mongoose. Dù MongoDB là NoSQL, hệ thống vẫn cần thiết kế quan hệ dữ liệu rõ ràng.
Không nên hiểu NoSQL là không cần quan hệ. Những dữ liệu như Owner, Property, Room, Contract và Invoice có liên hệ nghiệp vụ chặt chẽ. Việc dùng MongoDB không có nghĩa là gom toàn bộ dữ liệu vào một document lớn.
Quyết định thiết kế:
Dùng collection riêng cho những thực thể có vòng đời độc lập.
Dùng ObjectId để tham chiếu giữa các collection.
Lưu snapshot cho dữ liệu tài chính cần bảo toàn lịch sử.
Dùng index để tăng tốc truy vấn và bảo đảm một số ràng buộc duy nhất.
Dùng transaction cho các thao tác cập nhật nhiều collection có tính nguyên tử.
10. Danh sách Collection
Chốt V1 — 9 collections
Collection
Chức năng
Quan hệ
users
Tài khoản
Owner, Tenant
properties
Nhà/cơ sở cho thuê
Owner
rooms
Phòng
Property
contracts
Hợp đồng
Room, Tenant, Owner
meterreadings
Chỉ số điện nước
Room, Contract
invoices
Hóa đơn
Room, Contract, Tenant
payments
Ghi nhận thanh toán
Invoice, Owner
maintenancerequests
Yêu cầu sửa chữa
Room, Tenant, Owner
contactrequests
Yêu cầu liên hệ
Room, Property

11. Schema chi tiết
Các schema dưới đây là đặc tả logic, không phải code Mongoose hoàn chỉnh. Thành viên triển khai cần giữ đúng tên field, kiểu dữ liệu và quan hệ.
11.1. User
User {
  _id: ObjectId
  fullName: string
  email: string
  phone: string
  passwordHash: string
  role: "OWNER" | "TENANT"
  isActive: boolean
  mustChangePassword: boolean
  createdAt: Date
  updatedAt: Date
}
Quy tắc:
Email duy nhất.
Không lưu password dạng plaintext.
passwordHash không được trả về frontend.
role chỉ nhận OWNER hoặc TENANT.
mustChangePassword = true với tài khoản Tenant mới được cấp mật khẩu tạm; chuyển thành false sau khi Tenant đổi mật khẩu thành công.
Guest không cần record trong collection này.
Index:
Unique index trên email.
Index trên role.
11.2. Property
Property {
  _id: ObjectId
  ownerId: ObjectId
  name: string
  address: string
  description?: string
  images: string[]
  isActive: boolean
  createdAt: Date
  updatedAt: Date
}
Quy tắc:
ownerId tham chiếu users.
Chỉ Owner tương ứng mới có quyền sửa.
images chứa URL Cloudinary.
isActive hỗ trợ ngừng hiển thị Property mà không xóa lịch sử.
Index:
- { ownerId: 1 }.
11.3. Room
Room {
  _id: ObjectId
  propertyId: ObjectId
  name: string
  area: number
  rentPrice: number
  electricityUnitPrice: number
  waterUnitPrice: number
  serviceFee: number
  description?: string
  images: string[]
  status: "AVAILABLE" | "OCCUPIED"
  createdAt: Date
  updatedAt: Date
}
Quy tắc:
Giá và diện tích không được âm.
propertyId phải tồn tại.
Status được backend cập nhật theo Contract.
Giá phòng có thể thay đổi, nhưng Invoice và Contract cũ giữ snapshot riêng.
Index:
{ propertyId: 1 }.
{ status: 1, rentPrice: 1 } phục vụ lọc phòng trống theo giá.
11.4. Contract
Contract {
  _id: ObjectId
  roomId: ObjectId
  tenantId: ObjectId
  ownerId: ObjectId
  startDate: Date
  expectedEndDate?: Date
  actualEndDate?: Date
  rentPrice: number
  electricityUnitPrice: number
  waterUnitPrice: number
  serviceFee: number
  depositAmount: number
  status: "ACTIVE" | "ENDED"
  note?: string
  createdAt: Date
  updatedAt: Date
}
Giải thích:
roomId: phòng được thuê.
tenantId: tài khoản người thuê.
ownerId: chủ nhà quản lý hợp đồng.
rentPrice: giá thuê đã chốt khi ký.
depositAmount: tiền đặt cọc.
expectedEndDate: ngày kết thúc dự kiến.
actualEndDate: ngày kết thúc thực tế.
Index quan trọng:
{ roomId: 1, status: 1 }.
{ tenantId: 1, status: 1 }.
Partial unique index trên roomId cho các document có status = ACTIVE.
Partial unique index giúp Database ngăn việc có hai Contract đang hoạt động cho cùng một Room, thay vì chỉ dựa vào kiểm tra trong code.
11.5. MeterReading
MeterReading {
  _id: ObjectId
  roomId: ObjectId
  contractId: ObjectId
  readingType: "BASELINE" | "MONTHLY"
  period: string
  electricityPrevious: number
  electricityCurrent: number
  waterPrevious: number
  waterCurrent: number
  recordedBy: ObjectId
  recordedAt: Date
  createdAt: Date
  updatedAt: Date
}
Ví dụ period = "2026-11".
Các trường Previous và Current được lưu cùng nhau nhằm bảo toàn dữ liệu tại thời điểm ghi nhận. Không nên mỗi lần xem hóa đơn lại suy ra chỉ số cũ từ một document có thể đã thay đổi.
Index:
Unique compound index { contractId: 1, period: 1 }.
Với BASELINE, period = "BASELINE"; với MONTHLY, period = YYYY-MM. Index này cho phép mỗi Contract có một baseline riêng, kể cả khi Room được cho thuê lại.
11.6. Invoice
Invoice {
  _id: ObjectId
  roomId: ObjectId
  contractId: ObjectId
  tenantId: ObjectId
  ownerId: ObjectId

  period: string
  dueDate: Date

  rentAmount: number

  electricity: {
    previous: number
    current: number
    usage: number
    unitPrice: number
    amount: number
  }

  water: {
    previous: number
    current: number
    usage: number
    unitPrice: number
    amount: number
  }

  serviceFee: number
  totalAmount: number

  status: "UNPAID" | "PAID"
  issuedAt: Date

  createdAt: Date
  updatedAt: Date
}
Invoice lưu các mức giá và kết quả tính toán tại thời điểm phát hành.
Ví dụ: tháng 10 giá điện là 3.500 đồng/kWh. Tháng 11 Owner tăng giá lên 4.000 đồng/kWh. Hóa đơn tháng 10 vẫn phải hiển thị 3.500 đồng/kWh.
Index:
Unique compound index { roomId: 1, period: 1 }.
{ tenantId: 1, status: 1 }.
{ ownerId: 1, period: 1 }.
{ ownerId: 1, status: 1, dueDate: 1 }.
11.7. Payment
Payment {
  _id: ObjectId
  invoiceId: ObjectId
  ownerId: ObjectId
  amount: number
  method: "CASH" | "BANK_TRANSFER" | "OTHER"
  paidAt: Date
  note?: string
  recordedBy: ObjectId
  createdAt: Date
}
Quy tắc:
Một Invoice chỉ có một Payment trong V1.
amount phải bằng Invoice.totalAmount.
Chỉ Owner quản lý Invoice được ghi nhận thanh toán.
Payment không được dùng để biểu diễn giao dịch ngân hàng đã xác thực; đây chỉ là bản ghi do Owner xác nhận.
Index:
- Unique index { invoiceId: 1 }.
11.8. MaintenanceRequest
MaintenanceRequest {
  _id: ObjectId
  roomId: ObjectId
  tenantId: ObjectId
  ownerId: ObjectId
  title: string
  description: string
  images: string[]
  status: "NEW" | "PROCESSING" | "DONE"
  ownerNote?: string
  createdAt: Date
  updatedAt: Date
  completedAt?: Date
}
Index:
{ tenantId: 1, createdAt: -1 }.
{ ownerId: 1, status: 1 }.
11.9. ContactRequest
ContactRequest {
  _id: ObjectId
  roomId: ObjectId
  propertyId: ObjectId
  guestName: string
  phone: string
  email?: string
  message?: string
  status: "NEW" | "CONTACTED" | "CLOSED"
  createdAt: Date
  updatedAt: Date
}
Index:
- { propertyId: 1, status: 1, createdAt: -1 }.
12. Quan hệ dữ liệu
User (Owner)
1 — N
Property
1 — N
Room
1 — N (lịch sử)
Contract
1 — N
MeterReading
1 — N
Invoice
1 — 0..1
Payment
Room cũng liên kết với
MaintenanceRequest
ContactRequest
Đây là sơ đồ quan hệ logic, không phải sơ đồ ERD theo chuẩn quan hệ SQL. Trong MongoDB, các quan hệ được thể hiện qua ObjectId references và truy vấn giữa các collection.
13. Các quy tắc toàn vẹn dữ liệu
Đây là phần đặc biệt quan trọng khi code.
Ràng buộc
Cách bảo vệ
Email duy nhất
Unique index
Một phòng tối đa một hợp đồng ACTIVE
Partial unique index
Một phòng một hóa đơn mỗi tháng
Unique compound index
Một Contract một bản ghi chỉ số cho mỗi kỳ (bao gồm BASELINE)
Unique compound index { contractId, period }
Một hóa đơn tối đa một Payment
Unique index
Chỉ số mới không thấp hơn chỉ số cũ
Zod + Service validation
Room phải thuộc Property của Owner
Authorization + Service
Tenant chỉ xem Invoice của mình
Query theo tenantId
Không tạo hóa đơn trùng
Unique index + kiểm tra nghiệp vụ
Cập nhật Contract và Room đồng bộ
MongoDB transaction

Lưu ý kỹ thuật: kiểm tra bằng if trong Service không đủ để chống race condition. Hai request có thể cùng kiểm tra Room đang trống rồi cùng tạo Contract. Unique index và transaction mới giúp bảo vệ dữ liệu ở tầng Database.
PHẦN 4 — BACKEND ARCHITECTURE & API CONTRACT
14. Quy ước API thống nhất
14.1. Base URL
/api/v1
Tất cả API sử dụng JSON, trừ các endpoint upload ảnh sử dụng multipart/form-data.
14.2. Quy ước đặt tên
Dùng danh từ số nhiều cho resource.
Dùng kebab-case cho URL.
Không đặt tên endpoint theo hành động nếu có thể dùng HTTP method.
ID được truyền bằng path parameter.
Filter và pagination dùng query parameter.
Ví dụ:
GET    /api/v1/rooms
GET    /api/v1/rooms/:id
POST   /api/v1/rooms
PUT    /api/v1/rooms/:id
DELETE /api/v1/rooms/:id
14.3. Quy ước response
Response thành công:
{
  "success": true,
  "message": "Request successful",
  "data": {},
  "meta": {}
}
meta chỉ xuất hiện khi cần phân trang hoặc thông tin bổ sung.
Response lỗi:
{
  "success": false,
  "error": {
    "code": "ROOM_NOT_AVAILABLE",
    "message": "Room is not available",
    "details": []
  }
}
Không trả stack trace, mật khẩu, token bí mật hoặc thông tin nội bộ Database về frontend.

Response phân trang thống nhất:
```json
{
  "success": true,
  "data": [],
  "meta": { "page": 1, "limit": 10, "total": 47, "totalPages": 5 }
}
```
Mặc định page = 1, limit = 10; limit tối đa = 100. Backend phải parse page/limit thành số nguyên dương, không dùng trực tiếp chuỗi req.query.
14.4. HTTP Status Code
Status
Ý nghĩa
Ví dụ
200
OK
Lấy dữ liệu, cập nhật thành công
201
Created
Tạo Room, Contract, Invoice
204
No Content
Xóa thành công nếu endpoint cần
400
Bad Request
Dữ liệu đầu vào sai
401
Unauthorized
Chưa đăng nhập hoặc token không hợp lệ
403
Forbidden
Không có quyền truy cập
404
Not Found
Không tìm thấy tài nguyên
409
Conflict
Phòng đã có hợp đồng, hóa đơn bị trùng
422
Unprocessable Entity
Dữ liệu hợp lệ về cấu trúc nhưng vi phạm quy tắc nghiệp vụ, nếu nhóm thống nhất dùng mã này
500
Internal Server Error
Lỗi ngoài dự kiến

Để đơn giản hóa, nhóm có thể dùng 400 cho validation và 409 cho xung đột nghiệp vụ. Điều quan trọng là phải thống nhất và không dùng status tùy tiện.

**Error Code Registry tối thiểu** (HTTP status và error code là hai khái niệm khác nhau):
| Nhóm | Error code | HTTP |
|---|---|---:|
| Auth | AUTH_INVALID_CREDENTIALS, AUTH_TOKEN_EXPIRED, AUTH_UNAUTHORIZED | 401 |
| Auth | AUTH_FORBIDDEN | 403 |
| User | USER_NOT_FOUND | 404 |
| User | USER_ALREADY_EXISTS, USER_INACTIVE | 409 / 403 |
| Property | PROPERTY_NOT_FOUND | 404 |
| Property | PROPERTY_FORBIDDEN | 403 |
| Room | ROOM_NOT_FOUND | 404 |
| Room | ROOM_NOT_AVAILABLE, ROOM_ALREADY_OCCUPIED, ROOM_DUPLICATE_NAME | 409 |
| Contract | CONTRACT_NOT_FOUND | 404 |
| Contract | CONTRACT_ALREADY_ACTIVE, CONTRACT_ALREADY_ENDED | 409 |
| Meter | METER_READING_INVALID, METER_READING_DUPLICATE, METER_PERIOD_MISSING | 400 / 409 |
| Invoice | INVOICE_NOT_FOUND | 404 |
| Invoice | INVOICE_DUPLICATE, INVOICE_ALREADY_PAID | 409 |
| Payment | PAYMENT_ALREADY_EXISTS, PAYMENT_AMOUNT_MISMATCH | 409 / 400 |
| Maintenance | MAINTENANCE_NOT_FOUND, MAINTENANCE_FORBIDDEN | 404 / 403 |
| Upload | UPLOAD_INVALID_TYPE, UPLOAD_FILE_TOO_LARGE | 400 |
Các module phải dùng code thống nhất; không tự tạo nhiều tên khác nhau cho cùng một lỗi. Message có thể thân thiện với người dùng, nhưng code phải ổn định để Frontend xử lý.
15. API Modules
15.1. Authentication
Method
Endpoint
Chức năng
Quyền
POST
/auth/login
Đăng nhập
Public
GET
/auth/me
Lấy thông tin người đang đăng nhập
Authenticated
PATCH
/auth/profile
Cập nhật hồ sơ
Authenticated
PATCH
/auth/change-password
Đổi mật khẩu
Authenticated

Đăng nhập nhận:
{
  "email": "owner@example.com",
  "password": "password123"
}
Response:
{
  "success": true,
  "data": {
    "user": {
      "id": "USER_ID",
      "fullName": "Demo Owner",
      "email": "owner@example.com",
      "role": "OWNER",
      "mustChangePassword": false
    },
    "token": "JWT_TOKEN"
  }
}
V1 lưu JWT trong localStorage. Axios request interceptor tự gắn `Authorization: Bearer <token>` vào request cần xác thực. Khi nhận 401, response interceptor xóa token và đưa Auth state về trạng thái đăng xuất; 403 không được tự động logout. Logout là thao tác phía Client: xóa token và reset Auth state. V1 không có refresh token, token blacklist hoặc cơ chế revoke phía Server.

Nếu `user.mustChangePassword = true`, Frontend chuyển Tenant tới màn hình đổi mật khẩu ngay sau đăng nhập. Backend phải chặn các API nghiệp vụ khác của Tenant cho đến khi đổi mật khẩu thành công; vẫn cho phép `GET /auth/me` và `PATCH /auth/change-password`. Khi đổi mật khẩu thành công, Backend cập nhật `mustChangePassword = false`. Owner không bị áp dụng quy tắc này.

JWT payload chỉ chứa thông tin tối thiểu:
{
  "sub": "USER_ID",
  "role": "OWNER",
  "iat": 0,
  "exp": 0
}
Không đưa password, passwordHash hoặc thông tin nhạy cảm vào payload.
15.2. Properties
Method
Endpoint
Chức năng
GET
/properties
Lấy Property của Owner
GET
/properties/:id
Xem chi tiết
POST
/properties
Tạo Property
PUT
/properties/:id
Cập nhật Property
DELETE
/properties/:id
Ngừng/xóa Property theo điều kiện

Guest không được truy cập API quản lý Property. Guest chỉ xem thông tin công khai thông qua API phòng trống.
15.3. Rooms
Method
Endpoint
Chức năng
GET
/rooms
Danh sách Room của Owner (hỗ trợ propertyId, status, page, limit)
GET
/rooms/:id
Chi tiết Room
POST
/rooms
Tạo Room
PUT
/rooms/:id
Cập nhật Room
DELETE
/rooms/:id
Xóa Room nếu đủ điều kiện
GET
/public/rooms
Danh sách phòng trống
GET
/public/rooms/:id
Chi tiết phòng công khai

Filter công khai:
GET /api/v1/public/rooms?minPrice=1000000&maxPrice=4000000&minArea=15&page=1&limit=10
Backend phải tự giới hạn các trường được trả ra công khai. Không trả thông tin người thuê, hợp đồng hoặc dữ liệu quản lý nội bộ.
15.4. Tenant Users
Method
Endpoint
Chức năng
Quyền
POST
/users/tenants
Tạo tài khoản Tenant và cấp mật khẩu tạm
Owner
GET
/users/tenants
Danh sách Tenant trong phạm vi Owner
Owner
GET
/users/tenants/:id
Chi tiết Tenant trong phạm vi Owner
Owner
PATCH
/users/tenants/:id/deactivate
Vô hiệu hóa tài khoản Tenant
Owner

Chính sách tạo tài khoản V1:
- Owner gửi `fullName`, `email` và `phone`; không gửi password.
- Backend sinh mật khẩu tạm ngẫu nhiên gồm 12 ký tự bằng bộ sinh số ngẫu nhiên bảo mật của Node.js, hash bằng bcrypt rồi lưu `passwordHash`.
- Backend đặt `mustChangePassword = true` và `isActive = true`.
- Response trả `temporaryPassword` đúng một lần để Owner chuyển cho Tenant. Không lưu plaintext, không trả lại ở các lần đọc sau và tuyệt đối không ghi mật khẩu tạm vào log.
- Tenant phải đổi mật khẩu ở lần đăng nhập đầu tiên. Sau khi đổi thành công, Backend đặt `mustChangePassword = false`.
- Email phải duy nhất. Owner không được tạo tài khoản OWNER qua endpoint này.
- V1 không xóa cứng tài khoản Tenant; Owner chỉ có thể vô hiệu hóa bằng endpoint deactivate. Tài khoản `isActive = false` không được đăng nhập, nhưng dữ liệu hợp đồng/hóa đơn lịch sử vẫn được giữ.

15.5. Contracts
Method
Endpoint
Chức năng
GET
/contracts
Danh sách hợp đồng
GET
/contracts/:id
Chi tiết hợp đồng
POST
/contracts
Tạo hợp đồng
PATCH
/contracts/:id/end
Kết thúc hợp đồng
GET
/tenant/contracts
Hợp đồng của Tenant

Input tạo hợp đồng:
{
  "roomId": "ROOM_ID",
  "tenantId": "TENANT_ID",
  "startDate": "2026-12-01",
  "expectedEndDate": "2027-12-01",
  "depositAmount": 3000000,
  "baseline": {
    "electricityCurrent": 1250,
    "waterCurrent": 86
  },
  "note": ""
}

Backend lấy rentPrice, electricityUnitPrice, waterUnitPrice và serviceFee từ Room hiện tại, kiểm tra quyền Owner rồi snapshot vào Contract. Client không được tự gửi các giá này để ghi đè. Nếu cần thay đổi giá trước khi ký, Owner cập nhật Room trước khi tạo Contract. `ownerId` luôn lấy từ JWT.
ownerId không được lấy từ body mà phải lấy từ JWT của người đang đăng nhập.
15.6. Meter Readings
Method
Endpoint
Chức năng
GET
/meter-readings
Danh sách chỉ số
GET
/meter-readings/:id
Chi tiết
POST
/meter-readings
Tạo chỉ số một phòng
POST
/meter-readings/bulk
Nhập nhiều phòng
GET
/meter-readings/room/:roomId
Lịch sử chỉ số phòng

Input:
{
  "roomId": "ROOM_ID",
  "period": "2026-11",
  "electricityCurrent": 245,
  "waterCurrent": 48
}
Backend tự xác định chỉ số cũ từ bản ghi trước, không tin electricityPrevious do frontend gửi lên.
Bulk input:
{
  "period": "2026-11",
  "readings": [
    {
      "roomId": "ROOM_1",
      "electricityCurrent": 245,
      "waterCurrent": 48
    },
    {
      "roomId": "ROOM_2",
      "electricityCurrent": 190,
      "waterCurrent": 35
    }
  ]
}
Response bulk phải cho biết từng dòng thành công/thất bại, không chỉ trả một lỗi chung cho toàn bộ bảng. Mỗi dòng được xử lý độc lập; một dòng lỗi không rollback các Room hợp lệ khác. Backend tự tìm Contract ACTIVE của từng Room thuộc Owner đang đăng nhập để xác định `contractId`; Client không được tự chọn `contractId`.

Ví dụ response:
```json
{
  "success": true,
  "data": [
    { "roomId": "ROOM_1", "success": true, "readingId": "READING_1" },
    { "roomId": "ROOM_2", "success": false, "error": { "code": "METER_READING_INVALID", "message": "Chỉ số mới nhỏ hơn chỉ số trước" } }
  ],
  "meta": { "total": 2, "succeeded": 1, "failed": 1 }
}
```
Mỗi reading phải thuộc Contract ACTIVE tương ứng tại thời điểm ghi nhận. Khi tìm chỉ số gần nhất trước kỳ hiện tại, Backend bắt buộc lọc theo cùng `contractId` (bao gồm bản ghi `BASELINE` của Contract đó), không chỉ lọc theo `roomId`. Không dùng `dueDate` trong API ghi chỉ số; `dueDate` chỉ thuộc quy trình tạo Invoice.
15.7. Invoices
Method
Endpoint
Chức năng
GET
/invoices
Danh sách hóa đơn của Owner
GET
/invoices/:id
Chi tiết hóa đơn
POST
/invoices/generate
Tạo hóa đơn cho một phòng/kỳ
POST
/invoices/generate-bulk
Tạo hóa đơn hàng loạt (một kỳ, danh sách Room, dueDate chung)
GET
/tenant/invoices
Hóa đơn của Tenant
GET
/tenant/invoices/:id
Chi tiết hóa đơn của Tenant

Input tạo hóa đơn:
{
  "roomId": "ROOM_ID",
  "period": "2026-11",
  "dueDate": "2026-12-05"
}
Không nhận totalAmount, electricityAmount, waterAmount từ frontend làm giá trị tính toán chính thức.

Input tạo hóa đơn hàng loạt:
```json
{
  "period": "2026-11",
  "dueDate": "2026-12-05",
  "roomIds": ["ROOM_1", "ROOM_2"]
}
```
Response xử lý độc lập từng Room, ví dụ:
```json
{
  "success": true,
  "data": [
    { "roomId": "ROOM_1", "success": true, "invoiceId": "INVOICE_1" },
    { "roomId": "ROOM_2", "success": false, "error": { "code": "INVOICE_DUPLICATE", "message": "Hóa đơn kỳ này đã tồn tại" } }
  ],
  "meta": { "total": 2, "succeeded": 1, "failed": 1 }
}
```
Mỗi Room được xử lý độc lập; một Room lỗi không rollback các Invoice hợp lệ khác. Mỗi Invoice được tạo theo transaction riêng nếu quy trình có nhiều thao tác ghi liên quan.
15.8. Payments
Method
Endpoint
Chức năng
GET
/payments
Danh sách Payment của Owner
GET
/payments/:id
Chi tiết Payment
POST
/invoices/:invoiceId/payments
Ghi nhận đã thanh toán

Input:
{
  "method": "BANK_TRANSFER",
  "note": "Chuyển khoản tháng 11"
}
Backend tự lấy totalAmount từ Invoice, tự xác định Owner từ token và tự chuyển Invoice sang PAID.
15.9. Maintenance
Method
Endpoint
Chức năng
GET
/maintenance-requests
Owner xem yêu cầu
GET
/maintenance-requests/:id
Chi tiết
POST
/maintenance-requests
Tenant tạo yêu cầu
PATCH
/maintenance-requests/:id/status
Owner cập nhật trạng thái
GET
/tenant/maintenance-requests
Tenant xem yêu cầu của mình

Ảnh upload dùng multipart/form-data.
15.10. Contact Requests
Method
Endpoint
Chức năng
POST
/contact-requests
Guest gửi yêu cầu
GET
/contact-requests
Owner xem yêu cầu
PATCH
/contact-requests/:id/status
Owner cập nhật trạng thái

15.11. Dashboard
Method
Endpoint
Chức năng
GET
/dashboard/overview
Tổng quan số liệu
GET
/dashboard/revenue
Doanh thu theo tháng
GET
/dashboard/rooms
Thống kê trạng thái phòng
GET
/dashboard/overdue-invoices
Hóa đơn quá hạn

Dashboard phải tính dữ liệu theo ownerId của người đang đăng nhập, không truy vấn toàn bộ hệ thống.
16. API Input/Output và Validation
Một nguyên tắc: API contract không chỉ quy định URL. Nó phải quy định kiểu dữ liệu, điều kiện hợp lệ và quyền truy cập.

**Quy tắc validation và chống NoSQL Injection:**
- Mọi params, query và body từ Client phải được parse/validate bằng Zod trước khi Service sử dụng.
- Không truyền trực tiếp req.query hoặc object do Client gửi vào Mongoose filter/update.
- Không spread toàn bộ req.body vào Model hoặc `$set`; chỉ lấy các field được allowlist trong schema.
- Không chấp nhận toán tử MongoDB do Client cung cấp như `$gt`, `$where`, `$ne` trong filter.
- Validate ObjectId trước khi truy vấn; tạo query từ giá trị đã parse và điều kiện do Backend kiểm soát.
- Zod là lớp kiểm tra runtime, không thay thế authorization hoặc ràng buộc index ở Database.
Ví dụ tạo Room:
Input
{
  "propertyId": "PROPERTY_ID",
  "name": "P101",
  "area": 20,
  "rentPrice": 3000000,
  "electricityUnitPrice": 3500,
  "waterUnitPrice": 25000,
  "serviceFee": 100000
}
Validation
propertyId phải hợp lệ.
Property phải thuộc Owner hiện tại.
name không được rỗng.
area > 0.
Các mức giá phải lớn hơn hoặc bằng 0.
Không tạo trùng mã phòng trong cùng Property.
Output
{
  "success": true,
  "message": "Room created successfully",
  "data": {
    "id": "ROOM_ID",
    "name": "P101",
    "status": "AVAILABLE"
  }
}
Không cho phép client gửi các field quản trị như:
ownerId.
status tùy ý.
createdAt.
updatedAt.
Các field tài chính đã được Backend tính toán.
Các query filter chỉ nhận field được allowlist; page/limit phải là số nguyên hợp lệ; period phải đúng YYYY-MM; date phải parse được và được diễn giải theo timezone nghiệp vụ đã quy định.
PHẦN 5 — FRONTEND ARCHITECTURE
17. Nguyên tắc tổ chức Frontend
Frontend sử dụng React + Vite + TypeScript.
Mục tiêu là phân tách:
Trang (Page): đại diện cho một màn hình hoàn chỉnh.
Component: thành phần giao diện có thể tái sử dụng.
Hook: đóng gói logic có thể dùng lại.
API Service: giao tiếp với Backend.
State Management: quản lý dữ liệu và trạng thái dùng chung.
Không để toàn bộ logic trong một file Page. Nhưng cũng không tách một component nhỏ thành quá nhiều file nếu không cần thiết.
18. Route Structure
18.1. Public Routes
Route
Page
Chức năng
/
HomePage
Trang chủ
/rooms
PublicRoomListPage
Danh sách phòng trống
/rooms/:id
PublicRoomDetailPage
Chi tiết phòng
/login
LoginPage
Đăng nhập
/404
NotFoundPage
Không tìm thấy trang

18.2. Owner Routes
Route
Page
Chức năng
/owner
OwnerDashboardPage
Tổng quan
/owner/properties
PropertyListPage
Danh sách nhà
/owner/properties/new
PropertyCreatePage
Tạo nhà
/owner/properties/:id
PropertyDetailPage
Chi tiết nhà
/owner/rooms
RoomListPage
Danh sách phòng
/owner/rooms/new
RoomCreatePage
Tạo phòng
/owner/rooms/:id
RoomDetailPage
Chi tiết phòng
/owner/contracts
ContractListPage
Danh sách hợp đồng
/owner/contracts/new
ContractCreatePage
Tạo hợp đồng
/owner/contracts/:id
ContractDetailPage
Chi tiết hợp đồng
/owner/meters
MeterReadingPage
Nhập chỉ số điện nước
/owner/invoices
InvoiceListPage
Quản lý hóa đơn
/owner/invoices/:id
InvoiceDetailPage
Chi tiết hóa đơn
/owner/payments
PaymentListPage
Lịch sử thanh toán
/owner/maintenance
MaintenanceManagementPage
Xử lý bảo trì
/owner/contacts
ContactRequestPage
Yêu cầu liên hệ

18.3. Tenant Routes
Route
Page
Chức năng
/tenant
TenantDashboardPage
Tổng quan người thuê
/tenant/contract
TenantContractPage
Hợp đồng của mình
/tenant/invoices
TenantInvoiceListPage
Danh sách hóa đơn
/tenant/invoices/:id
TenantInvoiceDetailPage
Chi tiết hóa đơn
/tenant/maintenance
TenantMaintenancePage
Yêu cầu sửa chữa
/tenant/maintenance/new
MaintenanceCreatePage
Gửi yêu cầu

18.4. Nested Routes
Sử dụng layout riêng:
PublicLayout
OwnerLayout
TenantLayout
Ví dụ:
<Route element={<OwnerLayout />}>
  <Route
    path="/owner"
    element={<OwnerDashboardPage />}
  />
  <Route
    path="/owner/rooms"
    element={<RoomListPage />}
  />
</Route>
Trong OwnerLayout phải có <Outlet /> để hiển thị Page con.
Protected Route phải kiểm tra:
Đã đăng nhập chưa?
Role có đúng không?
Nếu sai Role thì chuyển hướng đến khu vực phù hợp hoặc trang 403.
Đây chỉ là bảo vệ giao diện. Backend vẫn phải kiểm tra quyền trên API.
19. State Management
Đề bài yêu cầu cả Context API và Redux Toolkit. Không nên sử dụng hai công cụ này cho cùng một loại state nếu không có lý do.
Chốt V1
Công cụ
Phạm vi
Context API
Authentication context và Theme context
Redux Toolkit
Dữ liệu nghiệp vụ dùng chung và trạng thái giao tiếp API
useState
State cục bộ của component
useRef
Tham chiếu DOM, giữ giá trị không cần render
useMemo/useCallback
Tối ưu có lý do, không dùng đại trà

Các Redux slice dự kiến:
propertySlice
roomSlice
contractSlice
invoiceSlice
maintenanceSlice
Không nhất thiết phải tạo slice cho mọi collection. Chỉ tạo khi có nhu cầu quản lý state dùng chung.
20. Custom Hooks
Đề bài yêu cầu ít nhất hai custom hooks.
V1 đề xuất:
Hook
Trách nhiệm
useAuth()
Truy cập trạng thái người dùng và thao tác đăng nhập/đăng xuất
useDebounce()
Trì hoãn truy vấn khi người dùng nhập từ khóa lọc
usePagination()
Quản lý trang hiện tại và số lượng bản ghi
useModal()
Quản lý trạng thái mở/đóng modal

Chỉ cần triển khai tối thiểu hai hook hoạt động thực sự. Không tạo hook chỉ để đủ số lượng.
21. UI Component System
21.1. Component dùng chung
Nhóm
Component
Button
Button, IconButton
Form
Input, Textarea, Select, Checkbox, FormField
Feedback
Alert, Toast, Loading, Skeleton, EmptyState
Overlay
Modal, ConfirmDialog, Dropdown
Data
Table, Pagination, Badge, StatusLabel
Layout
Sidebar, Navbar, PageHeader, Breadcrumb
Content
Card, StatCard, Avatar, Tabs
Filter
SearchInput, FilterPanel, DatePicker

Tối thiểu 15 component có thể tái sử dụng. Không tính những component chỉ là một thẻ HTML bọc lại mà không có chức năng hoặc cấu trúc tái sử dụng thực chất.
21.2. Quy ước giao diện
Responsive cho desktop, tablet và mobile.
Màu sắc và spacing thống nhất.
Loading state khi chờ API.
Empty state khi không có dữ liệu.
Error state khi API thất bại.
Form hiển thị lỗi gần field tương ứng.
Modal xác nhận với hành động có tính phá hủy.
Không sử dụng animation phức tạp trong V1.
21.3. Form Validation
V1 sử dụng React Hook Form kết hợp Zod và `@hookform/resolvers` cho form phức tạp. Các form nhỏ có thể dùng state đơn giản nếu hợp lý. Frontend validation phục vụ UX; Backend vẫn phải validate độc lập bằng Zod và là nơi quyết định cuối cùng.

21.4. Nguyên tắc gọi API
Không gọi Axios trực tiếp rải rác ở tất cả Page.
Ví dụ:
pages/
  rooms/
    RoomListPage.tsx

services/
  roomService.ts

store/
  roomSlice.ts
Page gọi action hoặc service, service chịu trách nhiệm gọi API.
Không viết một file API service chứa tất cả endpoint của toàn dự án.
PHẦN 6 — BUSINESS WORKFLOWS
22. Workflow 1: Tạo phòng
Owner
Input:
Property.
Tên phòng.
Diện tích.
Giá thuê.
Giá điện, nước.
Phí dịch vụ.
Ảnh và mô tả.
Quy trình:
Owner mở trang quản lý phòng.
Frontend gửi request tạo Room.
Backend xác thực JWT.
Kiểm tra Role OWNER.
Kiểm tra Property tồn tại và thuộc Owner.
Validate dữ liệu.
Lưu Room với status AVAILABLE.
Trả dữ liệu Room mới tạo.
Output: Room mới xuất hiện trong danh sách phòng.
Trường hợp lỗi:
Property không tồn tại → 404.
Property thuộc Owner khác → 403.
Giá âm/diện tích không hợp lệ → 400.
Tên phòng trùng trong cùng Property → 409.
23. Workflow 2: Tạo hợp đồng
Owner
Đây là luồng quan trọng nhất của hệ thống.
Input: Room, Tenant, ngày bắt đầu, tiền cọc và chỉ số điện/nước gốc tại thời điểm bàn giao. Backend lấy các mức giá hiện tại từ Room để snapshot vào Contract.
Quy trình:
Owner chọn phòng trống.
Chọn Tenant.
Nhập thông tin hợp đồng.
Frontend gửi POST /contracts.
Backend xác thực JWT và Role.
Kiểm tra Room thuộc Owner.
Kiểm tra Room còn AVAILABLE.
Kiểm tra Tenant tồn tại và có Role TENANT.
Kiểm tra giá thuê và ngày tháng hợp lệ.
Bắt đầu MongoDB transaction.
Đọc các mức giá hiện tại từ Room và tạo Contract ACTIVE với snapshot rentPrice, electricityUnitPrice, waterUnitPrice, serviceFee.
Tạo MeterReading BASELINE gắn với Contract mới: period = "BASELINE", previous = 0, current = chỉ số thực tế nhập tại thời điểm bàn giao.
Cập nhật Room thành OCCUPIED.
Commit transaction.
Trả Contract mới tạo.
Nếu bất kỳ bước tạo Contract, BASELINE hoặc cập nhật Room thất bại, transaction rollback. Không được tạo Contract mà Room vẫn trống, hoặc Room bị chiếm nhưng Contract không tồn tại.
24. Workflow 3: Kết thúc hợp đồng
Input: Contract ID.
Quy trình:
Owner chọn Contract cần kết thúc.
Backend kiểm tra Contract tồn tại.
Kiểm tra Contract thuộc Owner.
Kiểm tra trạng thái hiện tại là ACTIVE.
Bắt đầu transaction.
Cập nhật Contract thành ENDED.
Ghi actualEndDate.
Cập nhật Room thành AVAILABLE.
Commit transaction.
Output: Contract đã kết thúc, Room được giải phóng.
Trường hợp lỗi: Contract đã kết thúc thì trả 409, không xử lý lại như một thao tác thành công mới.
25. Workflow 4: Ghi chỉ số điện nước
Input: Room, kỳ tháng, chỉ số điện mới, chỉ số nước mới.
Quy trình:
Owner mở trang nhập chỉ số.
Frontend lấy danh sách phòng đang thuê.
Owner nhập chỉ số.
Backend kiểm tra quyền truy cập.
Tìm Contract ACTIVE của Room thuộc Owner đang đăng nhập; lấy `contractId` từ Contract này, không nhận `contractId` do Client gửi.
Tìm bản ghi chỉ số gần nhất trước kỳ hiện tại trong đúng `contractId`, bao gồm `BASELINE` nếu đây là kỳ đầu tiên của Contract. Không được lấy chỉ số từ Contract cũ đã ENDED của cùng Room.
Lấy chỉ số cũ.
Kiểm tra chỉ số mới không thấp hơn chỉ số cũ.
Kiểm tra chưa có MeterReading cho `contractId` và kỳ này.
Lưu MeterReading gắn với cả `roomId` và `contractId`.
Trả kết quả.
Bulk workflow:
Mỗi dòng được xử lý độc lập về mặt validation.
Response phải cho biết dòng nào thành công và dòng nào lỗi.
Không để một dòng sai khiến toàn bộ bảng mất dữ liệu hợp lệ.
Không tạo bản ghi trùng nếu Owner bấm submit nhiều lần.
26. Workflow 5: Tạo hóa đơn
Input: Room, kỳ tháng, ngày đến hạn.
Quy trình:
Owner chọn kỳ hóa đơn.
Chọn phòng cần tạo hóa đơn.
Frontend gửi request.
Backend xác thực Owner.
Kiểm tra Room thuộc Owner.
Kiểm tra Contract bao phủ trọn kỳ tháng (startDate không muộn hơn ngày đầu tháng; actualEndDate không sớm hơn ngày cuối tháng, nếu đã kết thúc). V1 không tính prorated rent.
Kiểm tra MeterReading đã tồn tại.
Kiểm tra chưa có Invoice cùng Room và kỳ.
Tính lượng điện/nước sử dụng.
Tính các khoản tiền.
Tạo Invoice với snapshot giá và số liệu.
Trả hóa đơn.
Điểm bắt buộc: việc tính toán phải ở Service Layer. Controller chỉ nhận request và trả response.
27. Workflow 6: Ghi nhận thanh toán
Input: Invoice ID và phương thức thanh toán.
Quy trình:
Owner mở Invoice.
Chọn xác nhận thanh toán.
Backend kiểm tra quyền.
Kiểm tra Invoice đang UNPAID.
Tạo Payment với số tiền bằng tổng hóa đơn.
Cập nhật Invoice thành PAID.
Commit transaction.
Trả kết quả.
Nếu hai request cùng ghi nhận thanh toán một hóa đơn, chỉ một request được thành công. Unique index trên invoiceId và transaction bảo vệ tính nhất quán.
28. Workflow 7: Tenant xem hóa đơn
Input: Invoice ID hoặc truy vấn danh sách hóa đơn.
Quy trình:
Tenant đăng nhập.
Frontend gọi API Tenant.
Backend xác thực JWT.
Kiểm tra Role TENANT.
Truy vấn Invoice theo tenantId lấy từ token.
Trả danh sách hóa đơn.
Tenant xem chi tiết.
Không lấy tenantId từ query hoặc body để xác định quyền xem.
29. Workflow 8: Gửi yêu cầu bảo trì
Input: Tiêu đề, mô tả, ảnh.
Quy trình:
Tenant mở form bảo trì.
Chọn ảnh và nhập nội dung.
Frontend gửi multipart request.
Backend kiểm tra JWT.
Kiểm tra Tenant có Contract ACTIVE với Room.
Multer tiếp nhận file.
Backend upload ảnh lên Cloudinary.
Nhận URL ảnh.
Lưu MaintenanceRequest.
Trả kết quả.
Nếu upload ảnh thành công nhưng lưu Database thất bại, cần xử lý ảnh không còn được tham chiếu. Có thể xóa ảnh vừa upload trên Cloudinary trong nhánh xử lý lỗi.
30. Workflow 9: Dashboard
Dashboard cần thống kê:
Tổng số Property.
Tổng số Room.
Số phòng trống.
Số phòng đang thuê.
Doanh thu theo tháng.
Tổng hóa đơn chưa thanh toán.
Số hóa đơn quá hạn.
Các số liệu phải được lọc theo ownerId.
Doanh thu được tính từ Payment. V1 chọn Payment làm nguồn ghi nhận doanh thu thực thu, không cộng tất cả Invoice đã phát hành. Room.status là dữ liệu denormalized phục vụ thống kê nhanh; Contract ACTIVE là nguồn sự thật nghiệp vụ. Dashboard có thể aggregate từ Room.status, nhưng phải có kịch bản kiểm tra/reconciliation đối chiếu Room.status với Contract ACTIVE để phát hiện lệch dữ liệu.
Đây là điểm cần phân biệt:
Tổng tiền hóa đơn: nghĩa vụ thanh toán đã phát sinh.
Doanh thu thực thu: số tiền đã được xác nhận nhận.
Công nợ: hóa đơn chưa thanh toán hoặc quá hạn.
Không được dùng tổng hóa đơn đã phát hành để gọi là doanh thu thực thu.
PHẦN 7 — CALCULATION & DATA CONSISTENCY
31. Công thức tính hóa đơn
31.1. Tiền thuê phòng

R=Contract.rentPrice
Không lấy giá thuê hiện tại trong Room vì Owner có thể thay đổi giá trong tương lai.
31.2. Tiền điện

E=(Ec-Ep)Pe
Trong đó:
Ec: chỉ số điện hiện tại.
Ep: chỉ số điện trước đó.
Pe: đơn giá điện.
Ví dụ:
Chỉ số cũ: 120 kWh.
Chỉ số mới: 180 kWh.
Đơn giá: 3.500 đồng/kWh.

E=(180-120)3500=210000
31.3. Tiền nước

W=(Wc-Wp)Pw
Ví dụ:
Chỉ số cũ: 35.
Chỉ số mới: 42.
Đơn giá: 25.000 đồng/đơn vị.

W=(42-35)25000=175000
31.4. Phí dịch vụ

S=Contract.serviceFee
Trong V1, phí dịch vụ được tính cố định theo tháng, lấy từ Contract snapshot và chụp lại vào Invoice khi phát hành. Đơn giá điện và nước cũng lấy từ Contract snapshot.
31.5. Tổng hóa đơn

T=R+E+W+S
Ví dụ:
Khoản
Số tiền
Tiền phòng
3.000.000
Tiền điện
210.000
Tiền nước
175.000
Phí dịch vụ
100.000
Tổng
3.485.000

31.6. Quy tắc xử lý tiền
Sử dụng kiểu number trong JavaScript để lưu số tiền VND nguyên.
Không sử dụng số thực có phần thập phân cho tiền VND trong V1.
Kiểm tra các phép tính và giới hạn giá trị hợp lệ.
Không làm tròn tùy tiện trong từng bước nếu không cần thiết.
Lưu kết quả tính toán vào Invoice để bảo toàn lịch sử.
32. Xác định kỳ hóa đơn và chỉ số cũ
Đây là một chi tiết cần chốt kỹ để tránh sai lệch số liệu.
Quyết định V1: mỗi phòng có một kỳ ghi chỉ số theo tháng, dữ liệu chỉ số phải liên tục từ kỳ khởi tạo.
Ví dụ:
Kỳ
Chỉ số điện
Kỳ khởi tạo
100
2026-10
150
2026-11
220
2026-12
280

Khi lập hóa đơn tháng 11:
Chỉ số cũ = 150.
Chỉ số mới = 220.
Điện sử dụng = 70.
Không được lấy chỉ số tháng 9 nếu tháng 10 đã tồn tại.
Nếu bỏ qua một kỳ, hệ thống phải yêu cầu bổ sung chỉ số kỳ thiếu trước khi tạo hóa đơn cho kỳ tiếp theo. Đây là lựa chọn chặt chẽ hơn việc âm thầm lấy một bản ghi cũ không liên tiếp.
Chú ý: mỗi Contract cần một chỉ số gốc riêng. Trong V1, Owner nhập chỉ số gốc ngay trong quy trình tạo Contract; BASELINE không tạo Invoice. Khi Room được thuê lại, Contract mới phải có BASELINE mới.
33. Xử lý các trường hợp biên
Tình huống
Cách xử lý
Chỉ số mới thấp hơn cũ
Từ chối
Chỉ số mới bằng cũ
Chấp nhận, lượng tiêu thụ bằng 0
Chưa có chỉ số gốc
Không tạo Invoice
Thiếu kỳ tháng trước
Yêu cầu bổ sung kỳ thiếu
Đã có MeterReading trong tháng
Từ chối tạo trùng
Đã có Invoice trong tháng
Từ chối tạo trùng
Room không có Contract phù hợp
Không phát hành Invoice
Giá phòng đổi sau khi phát hành Invoice
Không ảnh hưởng Invoice cũ
Invoice quá hạn nhưng chưa trả
Vẫn UNPAID, được tính vào danh sách quá hạn
Tenant xem Invoice của người khác
403
Owner khác sửa Room
403

34. Transaction và tính nhất quán
Transaction được sử dụng ở các thao tác cập nhật nhiều collection có liên hệ.
Các trường hợp cần transaction:
Tạo Contract + cập nhật Room.
Kết thúc Contract + cập nhật Room.
Tạo Payment + cập nhật Invoice.
Tạo Invoice nếu cần đồng thời cập nhật dữ liệu liên quan.
MongoDB Atlas cần chạy trên môi trường hỗ trợ transaction (replica set hoặc cluster phù hợp). Khi phát triển local, cần cấu hình MongoDB tương ứng; không nên giả định mọi cài đặt MongoDB local đều hỗ trợ transaction.
Idempotency: một thao tác gửi lại không được tạo dữ liệu trùng.
V1 bảo vệ bằng:
Unique index.
Kiểm tra trạng thái trước khi thực hiện.
Transaction.
Không cho tạo Invoice trùng Room + period.
Không cho ghi nhận Payment trùng Invoice.
35. Aggregation Pipeline
Đề bài yêu cầu tối thiểu một aggregation pipeline. V1 sẽ có ít nhất hai.
35.1. Thống kê doanh thu theo tháng
Nguồn dữ liệu: payments.
Luồng:
Match Payment thuộc Owner.
Match theo khoảng thời gian.
Group theo tháng của paidAt theo timezone `Asia/Ho_Chi_Minh`.
Sum amount.
Sort theo tháng.
Pseudo pipeline:
[
  {
    $match: {
      ownerId: ownerObjectId
    }
  },
  {
    $group: {
      _id: {
        monthKey: {
          $dateToString: {
            date: "$paidAt",
            format: "%Y-%m",
            timezone: "Asia/Ho_Chi_Minh"
          }
        }
      },
      revenue: { $sum: "$amount" }
    }
  },
  {
    $sort: {
      "_id.monthKey": 1
    }
  }
]
Kết quả:
[
  {
    "_id": {
      "monthKey": "2026-10"
    },
    "revenue": 12000000
  }
]
35.2. Thống kê phòng trống và đang thuê
Có thể dùng aggregation trên rooms, kết hợp $match, $group, $sum.
Ví dụ kết quả:
{
  "availableRooms": 5,
  "occupiedRooms": 12,
  "totalRooms": 17
}
35.3. Thống kê hóa đơn quá hạn
Điều kiện:

Overdue=(status=UNPAID)(dueDate<today)
Kết quả có thể trả:
Tổng số hóa đơn quá hạn.
Tổng tiền công nợ quá hạn.
Danh sách hóa đơn quá hạn.
PHẦN 8 — INFRASTRUCTURE & DEPLOYMENT
36. Môi trường phát triển
36.1. Local Development
Thành phần
Môi trường
Frontend
localhost:5173
Backend
localhost:5000
MongoDB
MongoDB local hoặc Atlas Development
Image Storage
Cloudinary
API Testing
Postman

Frontend gọi Backend qua biến môi trường:
VITE_API_BASE_URL=http://localhost:5000/api/v1
Backend:
PORT=5000
NODE_ENV=development
MONGODB_URI=your_mongodb_connection_string
JWT_SECRET=your_secret
JWT_EXPIRES_IN=2h
CLIENT_URL=http://localhost:5173
CLOUDINARY_CLOUD_NAME=your_cloud_name
CLOUDINARY_API_KEY=your_api_key
CLOUDINARY_API_SECRET=your_api_secret
Không commit file .env lên GitHub.
Timestamp lưu trong MongoDB theo UTC. Mọi kỳ tháng, ngày đến hạn và hiển thị thời gian nghiệp vụ dùng múi giờ `Asia/Ho_Chi_Minh`. Khi aggregate doanh thu theo tháng, phải chỉ định timezone `Asia/Ho_Chi_Minh` trong `$dateToString` hoặc phép tách năm/tháng tương đương; không mặc định dùng UTC vì giao dịch gần nửa đêm có thể bị xếp sai tháng theo giờ Việt Nam.
36.2. Production Deployment
User Browser
Vercel
React Frontend
HTTPS / REST API
Render
Node.js + Express Backend
MongoDB Atlas
Application Data
Cloudinary
Image Storage
36.3. Biến môi trường production
Backend cần cấu hình:
MONGODB_URI
JWT_SECRET
JWT_EXPIRES_IN
CLIENT_URL
Cloudinary credentials
NODE_ENV=production
Frontend cần cấu hình:
- VITE_API_BASE_URL
Không hardcode URL, API key hoặc thông tin kết nối trong source code.
36.4. CORS
Backend chỉ cho phép origin frontend được cấu hình qua CLIENT_URL; không dùng wildcard `*` trong môi trường có xác thực.
Không nên dùng:
cors({ origin: "*" })
khi API sử dụng authentication. Cấu hình CORS cần phù hợp với cách truyền JWT mà nhóm chọn.
36.5. Upload Policy và Rate Limit
Upload V1 chỉ chấp nhận JPEG, PNG và WebP; tối đa 5 MB mỗi ảnh và tối đa 5 ảnh trong một request. Multer giới hạn kích thước trước khi xử lý; Backend dùng thư viện `file-type` để kiểm tra chữ ký/magic bytes của nội dung file, không chỉ tin MIME type hoặc phần mở rộng do Client khai báo. Ảnh được upload lên Cloudinary; MongoDB chỉ lưu URL và metadata cần thiết. Nếu upload thành công nhưng ghi Database thất bại, Backend cố gắng xóa asset vừa tạo để tránh file mồ côi.

Dùng `express-rate-limit` ở mức cơ bản: `/auth/login` tối đa 5 request/phút/IP; `/contact-requests` tối đa 10 request/giờ/IP. Đây là biện pháp giảm spam/brute-force cơ bản, không phải hệ thống chống bot hoàn chỉnh.

36.6. Backup và dữ liệu demo
Có script seed dữ liệu mẫu.
Có tài khoản demo Owner và Tenant.
Không dùng dữ liệu cá nhân thật trong demo.
Không để dữ liệu demo phụ thuộc vào thứ tự chạy script.
Cần kiểm tra lại database sau khi seed.
PHẦN 9 — REPOSITORY STRUCTURE
37. Cấu trúc Repo tổng

boarding-house-management/
│
├── client/
│   ├── public/
│   ├── src/
│   │   ├── assets/
│   │   ├── components/
│   │   │   ├── common/
│   │   │   ├── forms/
│   │   │   ├── layout/
│   │   │   └── ui/
│   │   │
│   │   ├── pages/
│   │   │   ├── auth/
│   │   │   ├── public/
│   │   │   ├── owner/
│   │   │   └── tenant/
│   │   │
│   │   ├── layouts/
│   │   ├── routes/
│   │   ├── hooks/
│   │   ├── contexts/
│   │   ├── store/
│   │   │   └── slices/
│   │   ├── services/
│   │   ├── types/
│   │   ├── utils/
│   │   ├── constants/
│   │   ├── App.tsx
│   │   └── main.tsx
│   │
│   ├── .env.example
│   ├── package.json
│   └── vite.config.ts
│
├── server/
│   ├── src/
│   │   ├── config/
│   │   ├── middlewares/
│   │   ├── modules/
│   │   │   ├── auth/
│   │   │   ├── users/
│   │   │   ├── properties/
│   │   │   ├── rooms/
│   │   │   ├── contracts/
│   │   │   ├── meter-readings/
│   │   │   ├── invoices/
│   │   │   ├── payments/
│   │   │   ├── maintenance/
│   │   │   ├── contact-requests/
│   │   │   └── dashboard/
│   │   │
│   │   ├── utils/
│   │   ├── types/
│   │   ├── app.ts
│   │   └── server.ts
│   │
│   ├── scripts/
│   │   └── seed.ts
│   ├── .env.example
│   └── package.json
│
├── docs/
│   ├── PROJECT_HANDBOOK.md
│   └── AI_CONTEXT.md
│
├── .gitignore
├── README.md
└── package.json
38. Cấu trúc một Backend Module
Ví dụ contracts:

contracts/
├── contract.model.ts
├── contract.route.ts
├── contract.controller.ts
├── contract.service.ts
├── contract.validation.ts
└── contract.type.ts
Vai trò:
File
Trách nhiệm
model
Định nghĩa Mongoose Schema
route
Khai báo endpoint
controller
Nhận request và trả response
service
Xử lý nghiệp vụ
validation
Zod schema
type
Kiểu dữ liệu TypeScript

Không bắt buộc phải tạo Repository Layer riêng cho mỗi module. Với quy mô này, Mongoose Model + Service là đủ. Thêm tầng chỉ khi có nhu cầu cụ thể.
39. Cấu trúc một Frontend Feature
Ví dụ rooms:

rooms/
├── RoomListPage.tsx
├── RoomDetailPage.tsx
├── RoomCreatePage.tsx
├── components/
│   ├── RoomForm.tsx
│   ├── RoomCard.tsx
│   ├── RoomTable.tsx
│   └── RoomFilter.tsx
└── types.ts
Các Page sử dụng service riêng:
services/
├── authService.ts
├── propertyService.ts
├── roomService.ts
├── contractService.ts
├── invoiceService.ts
└── ...
40. Quy tắc đặt tên
Thành phần
Quy tắc
Ví dụ
Component
PascalCase
RoomTable.tsx
Page
PascalCase + Page
RoomListPage.tsx
Hook
camelCase, bắt đầu use
usePagination.ts
Service
camelCase + Service
roomService.ts
Model
PascalCase
Room.ts
Function
camelCase
createContract()
Constant
UPPER_SNAKE_CASE
API_BASE_URL
Route
kebab-case
/maintenance-requests
Database collection
tên số nhiều
contracts

PHẦN 10 — TEAM TASK ASSIGNMENT
41. Nguyên tắc chia việc
Nhóm hiện có sáu người. Nếu đề cương môn học/giảng viên quy định nhóm 3–4 người, Tech Lead phải xác nhận ngoại lệ trước khi chốt danh sách; tài liệu này không tự thay thế phê duyệt của giảng viên.

Việc chia module phải đáp ứng bốn điều kiện:
Mỗi thành viên có một phạm vi chức năng đủ rõ.
Mỗi thành viên có ít nhất một tính năng end-to-end (Frontend → API → Database).
Các module ít phụ thuộc trực tiếp vào code của nhau.
Có một người chịu trách nhiệm kiến trúc, tích hợp và kiểm soát chất lượng.
Không chia kiểu một người chỉ làm giao diện, một người chỉ viết API, một người chỉ thiết kế Database. Cách chia đó dễ khiến từng người hoàn thành phần mình nhưng không ai chịu trách nhiệm cho một chức năng hoàn chỉnh.
42. Phân công sáu thành viên
Tên các thành viên để trống để cả nhóm tự thống nhất.
Thành viên 1 — Tech Lead
Lâm
Module chính: Contract Management & System Integration
Trách nhiệm:
Chốt kiến trúc tổng thể và các quy ước chung.
Thiết kế database schema, API contract cùng các thành viên phụ trách module.
Xây dựng chức năng tạo hợp đồng.
Xử lý nghiệp vụ kết thúc hợp đồng.
Kiểm soát tính nhất quán giữa Contract và Room.
Review Pull Request.
Quản lý nhánh main, quyết định merge.
Kiểm tra tích hợp toàn hệ thống.
Theo dõi tiến độ và giải quyết xung đột kỹ thuật.
Đầu ra bắt buộc:
Contract UI.
Contract API.
Contract Service.
Kiểm tra quy tắc hợp đồng.
Test các trường hợp hợp đồng trùng và kết thúc hợp đồng.
Tài liệu API và quyết định kiến trúc được cập nhật.
Thành viên 2 — Authentication & User Management
Tên: __________________
Công việc:
Login.
JWT.
bcrypt.
Authentication Middleware.
Role Authorization.
Profile.
Quản lý tài khoản Tenant cơ bản.
Protected Route phía Frontend.
Auth Context.
Đầu ra: Giao diện đăng nhập, API đăng nhập, API hồ sơ, middleware xác thực và phân quyền, dữ liệu demo Owner/Tenant.
Phải phối hợp: Tech Lead để thống nhất JWT payload, role và cơ chế tạo tài khoản Tenant.
Thành viên 3 — Property & Room Management
Tên: __________________
Công việc:
Property CRUD.
Room CRUD.
Quản lý hình ảnh Property/Room.
Cloudinary upload.
Lọc phòng theo giá, diện tích.
Phân trang.
Public Room Listing.
Giao diện Guest tìm kiếm phòng.
Đầu ra: Quản lý nhà và phòng hoàn chỉnh, giao diện công khai, API tìm kiếm/lọc, upload ảnh.
Phải phối hợp: Tech Lead để thống nhất Room.status, cấu trúc Property/Room và quyền Owner.
Thành viên 4 — Meter Reading & Billing
Tên: __________________
Công việc:
Nhập chỉ số điện nước.
Nhập chỉ số hàng loạt.
Kiểm tra chỉ số cũ/mới.
Tạo hóa đơn.
Tính tiền điện, nước, thuê phòng và dịch vụ.
Lịch sử hóa đơn.
Validation các trường hợp biên.
Đầu ra: Giao diện nhập chỉ số, API MeterReading, API Invoice, Service tính hóa đơn và kiểm thử công thức.
Phải phối hợp: Tech Lead để thống nhất Contract, Room và các snapshot giá.
Thành viên 5 — Tenant Portal & Payment
Tên: __________________
Công việc:
Tenant Dashboard.
Tenant xem hợp đồng.
Tenant xem hóa đơn.
Tenant xem chi tiết hóa đơn.
Owner ghi nhận thanh toán.
Lịch sử thanh toán.
Trạng thái hóa đơn đã trả/chưa trả.
Đầu ra: Giao diện Tenant, API xem dữ liệu của Tenant, API Payment và kiểm tra phân quyền.
Phải phối hợp: Thành viên 2 về quyền Tenant, thành viên 4 về Invoice.
Thành viên 6 — Maintenance & Dashboard
Tên: __________________
Công việc:
Tenant gửi yêu cầu bảo trì.
Upload ảnh bảo trì.
Owner xem yêu cầu.
Owner cập nhật trạng thái.
Dashboard tổng quan.
Thống kê phòng trống/đang thuê.
Thống kê doanh thu và hóa đơn quá hạn.
Đầu ra: Maintenance UI/API, Dashboard UI/API, aggregation pipeline và kiểm thử quyền truy cập.
Phải phối hợp: Thành viên 3 về Room, thành viên 4 về Invoice và thành viên 5 về Payment.
Đây là phân chia theo module chức năng, không phải khối lượng tuyệt đối bằng nhau. 
Điểm cần chú ý: Dashboard là module phụ thuộc nhiều dữ liệu. Thành viên 6 không nên tự viết lại logic tính doanh thu hoặc logic xác định hóa đơn quá hạn. Module Dashboard chỉ truy vấn và tổng hợp theo quy tắc đã thống nhất.
43. Tiêu chí nghiệm thu từng thành viên
Không nghiệm thu bằng câu “đã code xong”.
Một module chỉ được xem là hoàn thành khi:
Có giao diện hoạt động.
Có API tương ứng.
Dữ liệu lưu và đọc được từ Database.
Có validation.
Có xử lý lỗi.
Có phân quyền.
Không phá vỡ API contract.
Có ít nhất một số test hoặc kịch bản kiểm thử thủ công.
Có hướng dẫn cách chạy và demo.
Mỗi thành viên phải giải thích được code của mình. Code do AI sinh ra vẫn là trách nhiệm của người nhận module.
PHẦN 11 — GIT WORKFLOW & DEVELOPMENT RULES
44. Quy tắc Git
Không push trực tiếp vào main.
Không tự ý merge PR của mình.
Mọi thay đổi phải đi qua Pull Request.
Tech Lead review PR.
PR phải có mô tả chức năng và cách kiểm tra.
Không commit .env.
Không commit node_modules.
Không sửa schema hoặc API của module khác khi chưa thống nhất.
Không merge code chưa chạy được.
44.1. Commit Message
Sử dụng quy ước đơn giản:
feat: add room management
feat: implement contract creation
fix: prevent duplicate invoice
fix: validate electricity reading
style: update dashboard layout
refactor: separate invoice service
docs: update API documentation
Không cần áp dụng một quy trình Git quá phức tạp. Quan trọng là lịch sử commit phải cho thấy thành viên thực sự làm gì.
45. Quy tắc Pull Request
Mỗi PR phải có:
## What changed?
Mô tả phần đã làm.

## Related module
Module liên quan.

## API / Database changes
Endpoint hoặc schema có thay đổi không?

## How to test?
Các bước kiểm tra.

## Screenshots
Ảnh giao diện nếu có.

## Notes
Các vấn đề cần người review chú ý.
Tech Lead kiểm tra tối thiểu:
Có đáp ứng nghiệp vụ không?
Input/output có đúng API contract không?
Có xử lý trường hợp dữ liệu không hợp lệ không?
Có kiểm tra quyền truy cập không?
Có làm hỏng module khác không?
Có code thừa hoặc phức tạp không cần thiết không?
Thành viên có giải thích được code không?
46. Quy tắc làm việc với AI
Đây là phần đặc biệt quan trọng vì nhóm sẽ sử dụng AI để hỗ trợ code.
Mỗi thành viên cần đưa tài liệu dự án và phạm vi module của mình cho AI trước khi yêu cầu triển khai.
Không để AI tự thiết kế lại hệ thống.
AI có thể:
Viết code theo đặc tả.
Giải thích code.
Tìm lỗi.
Đề xuất test case.
Tạo component.
Hỗ trợ debug.
Refactor trong phạm vi cho phép.
AI không được tự ý:
Đổi framework.
Đổi Database.
Đổi API contract.
Đổi tên field trong schema.
Thay đổi business rules.
Tạo thêm role.
Thêm thư viện không được thống nhất.
Bỏ validation hoặc authorization để code chạy nhanh hơn.

47. PROMPT GỬI AI:
PROJECT CONTEXT — BOARDING HOUSE MANAGEMENT SYSTEM
Bạn đang tham gia phát triển dự án Quản lý nhà trọ bằng React, TypeScript, Express và MongoDB.
1. Quy tắc bắt buộc
Đọc toàn bộ tài liệu Project Handbook được cung cấp trước khi viết code.
Không tự ý thay đổi kiến trúc, công nghệ, Database Schema, API Contract hoặc Business Rules.
Không tự ý thêm thư viện nếu chưa có lý do và chưa được Tech Lead đồng ý.
Sử dụng TypeScript.
Code dễ đọc, dễ debug, không over-engineering.
Không viết logic nghiệp vụ quan trọng ở Frontend.
Không tin dữ liệu nhạy cảm do Client gửi lên.
Backend phải kiểm tra Authentication và Authorization.
Không tự tạo field, endpoint hoặc trạng thái chưa có trong đặc tả.
2. Module được giao
[Điền tên module và phạm vi nhiệm vụ tại đây.]
3. Phạm vi được phép thay đổi
Chỉ triển khai các chức năng thuộc module được giao. Nếu phát hiện cần thay đổi API hoặc Schema dùng chung, phải nêu vấn đề và chờ Tech Lead xác nhận.
4. Quy trình làm việc
Đọc yêu cầu.
Tóm tắt cách hiểu về nghiệp vụ.
Liệt kê file dự kiến tạo hoặc sửa.
Xác định API, input, output và dữ liệu liên quan.
Đề xuất cách triển khai ngắn gọn.
Chờ xác nhận nếu có thay đổi ngoài phạm vi.
Viết code.
Kiểm tra lỗi và trường hợp biên.
Báo cáo các file đã sửa và cách chạy thử.
5. Yêu cầu đầu ra
Code hoạt động.
Không phá vỡ cấu trúc hiện tại.
Không hardcode dữ liệu nghiệp vụ.
Có xử lý loading, error và empty state ở Frontend.
Có validation ở Backend.
Có phân quyền đúng theo đặc tả.
Có hướng dẫn kiểm thử.
Nếu thiếu thông tin, hãy nêu rõ phần chưa được đặc tả. Không tự suy đoán rồi âm thầm triển khai.
Nếu yêu cầu người dùng hoặc đề xuất của AI mâu thuẫn với Handbook, phải chỉ rõ điều khoản mâu thuẫn và chờ Tech Lead xác nhận; không tự chọn một phía.
48. Nguyên tắc kiểm soát code AI
Một thành viên không được coi code là đúng chỉ vì AI trả lời rằng đã hoàn thành.
Trước khi gửi PR, thành viên phải:
Chạy code.
Kiểm tra kết quả.
Thử input sai.
Kiểm tra lỗi API.
Kiểm tra quyền truy cập.
Đọc lại phần code AI sinh ra.
Giải thích được các đoạn logic chính.
PHẦN 12 — TESTING, INTEGRATION & QUALITY CONTROL
49. Testing Strategy
Không cần xây dựng một hệ thống kiểm thử quá phức tạp. Nhưng các nghiệp vụ quan trọng phải có kịch bản kiểm tra rõ ràng.
V1 sử dụng ba mức:
Mức
Nội dung
Công cụ
Unit Test
Kiểm tra hàm tính toán, validation, nghiệp vụ độc lập
Vitest
API Test
Kiểm tra request/response và quyền truy cập
Postman
Integration Test
Kiểm tra luồng nhiều module và Database
Vitest + Supertest hoặc Postman

Vitest và Supertest là lựa chọn bổ sung để tự động hóa kiểm thử, không phải yêu cầu bắt buộc của đề bài. Nếu thời gian hạn chế, ưu tiên kiểm thử API và các luồng nghiệp vụ trọng yếu trước.
50. Test Cases bắt buộc
50.1. Authentication
Test
Kết quả mong đợi
Đăng nhập đúng tài khoản
Thành công, trả JWT
Sai mật khẩu
401
Email không tồn tại
401
Token hết hạn
401
Không có token
401
Tenant gọi API Owner
403

50.2. Room
Test
Kết quả mong đợi
Tạo phòng với dữ liệu hợp lệ
201
Giá âm
400
Property không tồn tại
404
Owner truy cập Property người khác
403
Tạo phòng trùng mã trong Property
409
Guest xem phòng Occupied
Không xuất hiện trong danh sách công khai

50.3. Contract
Test
Kết quả mong đợi
Tạo hợp đồng cho phòng trống
Contract + BASELINE + Room OCCUPIED cùng commit
Tạo hợp đồng mới cho phòng đã từng có hợp đồng ENDED
Tạo BASELINE mới theo Contract mới, không xung đột baseline cũ
Tạo hợp đồng cho phòng đang thuê
409
Tạo hợp đồng cho Property người khác
403
Tenant ID không tồn tại
404
Kết thúc hợp đồng đang hoạt động
Contract ENDED, Room AVAILABLE
Kết thúc hợp đồng đã kết thúc
409
Hai request cùng tạo Contract cho một Room
Chỉ một request thành công

50.4. Meter Reading & Invoice
Test
Kết quả mong đợi
Chỉ số tăng hợp lệ
Thành công
Chỉ số giảm
400
Chỉ số âm
400
Trùng kỳ
409
Thiếu kỳ trước
Không cho lập hóa đơn
Tạo Invoice hợp lệ
Tổng tiền đúng
Tạo Invoice trùng Room + period
409
Client gửi totalAmount giả
Backend bỏ qua và tự tính
Thay đổi giá phòng sau khi có Invoice
Invoice cũ không thay đổi

50.5. Payment
Test
Kết quả mong đợi
Owner ghi nhận thanh toán
Payment được tạo, Invoice PAID
Tenant ghi nhận thanh toán
403
Ghi nhận lần hai
409
Invoice thuộc Owner khác
403
Số tiền không bằng Invoice
Backend không chấp nhận

50.6. Maintenance
Test
Kết quả mong đợi
Tenant đang thuê gửi yêu cầu
Thành công
Tenant không thuê Room đó
403
Upload ảnh hợp lệ
Có URL Cloudinary
File không hợp lệ
Từ chối
Owner khác cập nhật yêu cầu
403
Tenant tự cập nhật trạng thái
403

50.7. Dashboard
Doanh thu chỉ tính Payment.
Không cộng Invoice chưa thanh toán vào doanh thu thực thu.
Phòng trống và phòng đang thuê phải khớp trạng thái Room.
Hóa đơn quá hạn phải lọc theo Owner.
Dashboard của hai Owner không được lẫn dữ liệu.
51. Integration Test — Các luồng phải chạy được trước Demo
Luồng kiểm thử xuyên suốt
Tạo Property
Owner đăng nhập → tạo Property → kiểm tra Database.
Tạo Room
Chọn Property → tạo Room → trạng thái AVAILABLE.
Tạo Tenant và Contract
Tạo hoặc chọn Tenant → lập hợp đồng → Room thành OCCUPIED.
Ghi chỉ số điện nước
Nhập chỉ số gốc → nhập chỉ số kỳ tháng → kiểm tra mức tiêu thụ.
Phát hành Invoice
Tạo hóa đơn → kiểm tra snapshot giá và tổng tiền.
Tenant xem hóa đơn
Đăng nhập Tenant → xem đúng hóa đơn của mình.
Owner xác nhận thanh toán
Tạo Payment → Invoice chuyển PAID → Dashboard cập nhật doanh thu.
Tenant gửi yêu cầu bảo trì
Upload ảnh → Owner nhận yêu cầu → chuyển trạng thái đến DONE.
Kết thúc hợp đồng
Contract ENDED → Room AVAILABLE → Guest có thể nhìn thấy phòng.
Đây là kịch bản demo quan trọng nhất. Nếu nhóm chỉ kiểm tra từng trang riêng lẻ mà chưa chạy được chuỗi này, hệ thống chưa được xem là tích hợp hoàn chỉnh.
PHẦN 13 — DEVELOPMENT ROADMAP
52. Thứ tự triển khai
Không nên để sáu người đồng loạt code mọi thứ ngay ngày đầu. Các module có phụ thuộc dữ liệu và API lẫn nhau.
Tôi đề xuất chia thành năm giai đoạn.
Giai đoạn
Nội dung
Kết quả
1. Foundation
Repo, TypeScript, Express, React, MongoDB, cấu hình chung
Cả nhóm chạy được project
2. Core Data
Auth, Property, Room, Contract
Quản lý được phòng và hợp đồng
3. Billing
MeterReading, Invoice, Payment
Hoàn thiện tính tiền và thanh toán
4. User Features
Tenant Portal, Maintenance, Public Listing
Các vai trò sử dụng được hệ thống
5. Integration
Dashboard, Testing, UI polish, Deployment
Bản demo hoàn chỉnh

52.1. Giai đoạn 1 — Foundation
Tech Lead thiết lập:
GitHub repository.
client/ và server/.
TypeScript config.
ESLint/formatter nếu nhóm thống nhất.
Express app.
React app.
MongoDB connection.
Environment variables.
API response format.
Error middleware.
Axios instance.
Router và Layout cơ bản.
Các thành viên khác có thể nghiên cứu module, viết UI mockup và chuẩn bị test case trong giai đoạn này, nhưng không nên tạo ra những bộ cấu trúc riêng không thống nhất.
52.2. Giai đoạn 2 — Core Data
Ưu tiên theo thứ tự:
Auth.
Property.
Room.
Contract.
Lý do: Room và Contract là nền tảng để các module điện nước, hóa đơn và bảo trì hoạt động.
52.3. Giai đoạn 3 — Billing
Thực hiện:
Meter Reading.
Invoice.
Payment.
Aggregation doanh thu.
Đây là giai đoạn cần Tech Lead kiểm tra kỹ logic dữ liệu và tính nhất quán.
52.4. Giai đoạn 4 — User Features
Thực hiện:
Tenant Portal.
Maintenance.
Public Room Listing.
Contact Request.
52.5. Giai đoạn 5 — Integration
Kiểm tra toàn bộ luồng.
Sửa lỗi.
Responsive.
Hoàn thiện Dashboard.
Deployment.
Chuẩn bị báo cáo.
Chuẩn bị video demo.
Chuẩn bị vấn đáp.
Không triển khai các tính năng nâng cao trước khi toàn bộ luồng cốt lõi chạy được.
PHẦN 14 — DEFENSE HANDBOOK
53. Những kiến thức mỗi thành viên cần hiểu
Đây không phải phần học thuộc câu trả lời. Mục tiêu là giúp thành viên hiểu tại sao hệ thống được thiết kế như vậy.
Chủ đề
Cần giải thích được
Client–Server
Frontend và Backend giao tiếp thế nào
React
Component, Props, State, Hook
React Router
Nested Route, Outlet, Protected Route
Context API
Quản lý state dùng chung
Redux Toolkit
Slice, Store, Dispatch, Selector
Express
Router, Middleware, Controller
REST API
GET, POST, PUT, PATCH, DELETE
TypeScript
Type, Interface, Compile-time checking
MongoDB
Document, Collection, ObjectId
Mongoose
Schema, Model, Query
JWT
Token, Payload, Expiration
bcrypt
Hashing mật khẩu
Zod
Runtime validation
Cloudinary
Upload và lưu trữ ảnh
Aggregation
Match, Group, Sum, Sort
Transaction
Atomicity khi cập nhật nhiều collection
Git
Branch, Commit, Pull Request, Merge

54. Bộ câu hỏi vấn đáp dự kiến
54.1. Kiến trúc hệ thống
Hỏi: Tại sao dự án dùng React + Express thay vì Next.js?
Trả lời:
Đề bài yêu cầu React Router và Express. Next.js có hệ thống routing riêng, nên sử dụng Next.js cùng React Router sẽ tạo ra hai cơ chế định tuyến không cần thiết. Dự án chủ yếu là giao diện quản lý nên React + Vite đáp ứng đủ yêu cầu và ít phức tạp hơn.
Hỏi: Modular Monolith là gì? Tại sao không dùng Microservices?
Trả lời:
Modular Monolith là một ứng dụng thống nhất nhưng được tổ chức thành các module nghiệp vụ. Microservices chia hệ thống thành nhiều dịch vụ triển khai độc lập.
Với quy mô nhóm và bài tập hiện tại, Modular Monolith giảm độ phức tạp triển khai, giao tiếp và debug. Các module vẫn được phân chia rõ ràng để dễ phát triển.
54.2. Database
Hỏi: MongoDB là NoSQL, tại sao vẫn cần quan hệ giữa các collection?
Trả lời:
NoSQL không đồng nghĩa với không có quan hệ dữ liệu. MongoDB hỗ trợ tham chiếu ObjectId giữa các document. Trong dự án, Room liên kết Property, Contract liên kết Room và Tenant, Invoice liên kết Contract. Việc thiết kế quan hệ giúp bảo đảm tính nhất quán và truy vấn đúng dữ liệu.
Hỏi: Tại sao không dùng SQL?
Trả lời:
Về mặt nghiệp vụ, PostgreSQL hoặc MySQL thực sự là lựa chọn phù hợp cho dữ liệu nhà trọ vì có nhiều quan hệ và ràng buộc. Tuy nhiên, đề bài yêu cầu MongoDB nên nhóm sử dụng MongoDB và chủ động bảo vệ các ràng buộc bằng schema, index, transaction và validation.
Hỏi: Tại sao không dùng Qdrant?
Trả lời:
Qdrant là cơ sở dữ liệu vector dùng cho tìm kiếm tương đồng ngữ nghĩa. Hệ thống nhà trọ chủ yếu truy vấn theo giá, diện tích, trạng thái, ID và các quan hệ nghiệp vụ. Không có bài toán tìm kiếm embedding nên Qdrant không cần thiết.
54.3. Authentication và Authorization
Hỏi: JWT dùng để làm gì?
Trả lời:
JWT là token chứa các claim được ký bởi server. Sau khi đăng nhập, client gửi token trong các request cần xác thực. Backend kiểm tra chữ ký và thời hạn token để xác định người dùng.
Hỏi: Tại sao không chỉ ẩn các nút quản lý trên Frontend?
Trả lời:
Frontend không phải môi trường đáng tin cậy. Người dùng có thể tự gửi HTTP request. Vì vậy, backend phải kiểm tra Role và quyền truy cập tài nguyên trên từng API.
54.4. Billing
Hỏi: Tại sao hóa đơn phải lưu snapshot giá?
Trả lời:
Giá thuê, điện và nước có thể thay đổi theo thời gian. Nếu chỉ tham chiếu giá hiện tại trong Room, hóa đơn lịch sử sẽ bị thay đổi khi Owner sửa giá. Snapshot giúp bảo toàn giá và số tiền tại thời điểm phát hành.
Hỏi: Tại sao Backend tự tính hóa đơn thay vì Frontend?
Trả lời:
Frontend có thể bị chỉnh sửa request. Nếu Backend nhận tổng tiền do Client gửi lên, người dùng có thể can thiệp vào số tiền. Vì vậy, Backend phải lấy dữ liệu đã lưu, tính toán và xác định kết quả cuối cùng.
54.5. Transaction và Index
Hỏi: Tại sao cần Transaction khi tạo Contract?
Trả lời:
Tạo Contract và cập nhật Room là hai thao tác có liên quan. Nếu một thao tác thành công còn thao tác kia thất bại, dữ liệu sẽ không nhất quán. Transaction đảm bảo cả hai cùng thành công hoặc cùng rollback.
Hỏi: Tại sao cần Unique Index khi đã kiểm tra dữ liệu trong code?
Trả lời:
Hai request có thể đến gần như đồng thời. Cả hai đều có thể đọc thấy Room còn trống trước khi một request ghi dữ liệu. Unique Index ở Database là lớp bảo vệ cuối cùng trước dữ liệu trùng.
54.6. Aggregation
Hỏi: Aggregation Pipeline là gì?
Trả lời:
Aggregation Pipeline là cơ chế xử lý dữ liệu qua nhiều stage. Mỗi stage thực hiện một bước như lọc, nhóm, tính toán hoặc sắp xếp. Dự án sử dụng nó để tổng hợp doanh thu theo tháng và thống kê phòng.
PHẦN 15 — README, DEMO & SUBMISSION
55. README
README là tài liệu hướng dẫn người khác chạy dự án, không phải nơi chép lại toàn bộ Project Handbook.
README cần có:
Tên và mô tả dự án.
Các chức năng chính.
Công nghệ sử dụng.
Cấu trúc repository.
Yêu cầu môi trường.
Hướng dẫn cài đặt.
Hướng dẫn chạy Frontend và Backend.
Cấu hình .env.
Tài khoản demo.
Link demo trực tuyến nếu có.
Ví dụ hướng dẫn chạy:
# Clone repository
git clone <repository-url>

# Install root dependencies if configured
npm install

# Install client dependencies
cd client
npm install
npm run dev

# Install server dependencies
cd ../server
npm install
npm run dev
Các lệnh trên là ví dụ theo cấu trúc đã đề xuất; khi tạo package.json, nhóm cần thống nhất script thực tế.
56. Tài khoản demo
Cần chuẩn bị ít nhất:
Role
Email mẫu
Mục đích
Owner
owner@example.com
Quản lý nhà trọ
Tenant
tenant@example.com
Xem hợp đồng và hóa đơn

Mật khẩu demo được cung cấp trong README hoặc báo cáo, không sử dụng mật khẩu thật.
Cần có dữ liệu seed để:
Owner có ít nhất một Property.
Property có một số Room.
Có phòng trống và phòng đang thuê.
Có Contract.
Có MeterReading.
Có Invoice chưa thanh toán và đã thanh toán.
Có MaintenanceRequest.
Nếu dữ liệu quá ít, Dashboard và các màn hình sẽ không thể hiện đầy đủ chức năng.
PHẦN 16 — CÁC QUYẾT ĐỊNH BỔ SUNG VÀ GIỚI HẠN V1
Đây là phần tôi chủ động bổ sung để tránh các khoảng trống mà các phần trước chưa quy định đầy đủ.
57. Cơ chế tạo tài khoản Tenant
V1 không mở chức năng đăng ký Tenant công khai.
Quy trình:
Owner tạo tài khoản Tenant thông qua chức năng quản lý người thuê.
Backend tạo User với Role TENANT.
Tài khoản được gắn với Contract khi Owner lập hợp đồng.
Tenant đăng nhập bằng thông tin tài khoản được cấp.
Tenant có thể đổi mật khẩu.
Bổ sung API:
Method
Endpoint
Quyền
POST
/users/tenants
Owner
GET
/users/tenants
Owner
GET
/users/tenants/:id
Owner trong phạm vi quản lý

Owner không được tạo tài khoản Owner khác thông qua API này.
Đây là cách đơn giản để demo luồng quản lý người thuê mà không cần xây dựng quy trình mời người dùng, xác nhận email hoặc quên mật khẩu phức tạp.
58. Chỉ số gốc
Schema MeterReading cần bổ sung một trường:
readingType: "BASELINE" | "MONTHLY"

BASELINE: chỉ số khởi tạo.
MONTHLY: chỉ số ghi nhận định kỳ.
Với bản ghi BASELINE, period được quy ước là "BASELINE". Với bản ghi hàng tháng, period là YYYY-MM.
Unique index là { contractId: 1, period: 1 }, không phải { roomId: 1, period: 1 }. Một Room có thể có nhiều Contract nối tiếp nhau; mỗi Contract phải có baseline riêng.
Khi Owner tạo Contract, form bắt buộc nhập chỉ số điện/nước hiện tại tại thời điểm bàn giao. Backend tạo Contract, tạo MeterReading BASELINE và cập nhật Room thành OCCUPIED trong cùng một transaction. Ở BASELINE, electricityPrevious và waterPrevious đặt bằng 0 để biểu diễn không có kỳ tiêu thụ trước trong Contract; electricityCurrent và waterCurrent là số thực đọc từ đồng hồ, không mặc định bằng 0.
Khi lập hóa đơn tháng đầu tiên, hệ thống lấy current của BASELINE làm previous.
59. Quy tắc tính tiền khi hợp đồng bắt đầu/kết thúc giữa tháng
V1 không hỗ trợ tính tiền thuê theo tỷ lệ ngày (prorated billing).
Một Invoice chỉ được phát hành cho kỳ tháng mà Contract có hiệu lực trọn kỳ. Nếu hợp đồng bắt đầu hoặc kết thúc giữa tháng, nhóm chưa xử lý tiền thuê theo ngày trong phiên bản này.
Đây là giới hạn có chủ đích để giữ công thức và quy trình hóa đơn đơn giản, nhất quán. Khi bảo vệ, cần nói rõ đây là phạm vi V1, không tuyên bố hệ thống đã xử lý mọi tình huống tính tiền thực tế.
60. Cơ chế lưu JWT
V1 chọn lưu JWT ở phía Client trong localStorage để đơn giản hóa triển khai và phù hợp với mô hình demo.
Tuy nhiên, cần hiểu trade-off:
Dễ triển khai và sử dụng lại token sau khi tải lại trang.
Nếu ứng dụng có lỗ hổng XSS, token trong localStorage có thể bị đánh cắp.
Đây không phải phương án bảo mật tối ưu cho một hệ thống production thực tế.
Backend vẫn phải xác minh chữ ký, thời hạn và quyền trên mỗi request. Không được xem việc có token ở localStorage là bằng chứng người dùng được phép truy cập mọi tài nguyên.


---

## 61. Change Log và quy tắc cập nhật tài liệu

| Phiên bản | Nội dung |
|---|---|
| V1.0 | Baseline kiến trúc, nghiệp vụ, schema, API và phân công ban đầu |
| V1.1 | Làm rõ BASELINE theo Contract; sửa unique index MeterReading; snapshot đầy đủ giá trong Contract; đồng bộ JWT; bổ sung validation chống NoSQL Injection, error code, pagination, upload, rate limit, timezone, quyền Tenant và quy tắc bảo trì; chuẩn hóa đánh số |
| V1.1.1 | Sửa mô tả bulk MeterReading; giới hạn truy vấn chỉ số theo contractId; thống nhất aggregation monthKey; quy định mật khẩu tạm và đổi mật khẩu lần đầu cho Tenant; bổ sung response mẫu bulk Invoice và kiểm tra magic bytes bằng file-type |

Mọi thay đổi sau V1.1 phải ghi rõ:
1. Phiên bản và ngày thay đổi.
2. Điều khoản bị thay đổi.
3. Lý do thay đổi.
4. Ảnh hưởng đến Database, API, Frontend, Backend và test.
5. Người phê duyệt.

Không sửa trực tiếp quy tắc đã chốt trong code mà không cập nhật Handbook.
