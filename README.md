# Hospital Drug Association Mining System

**Hệ thống khai phá luật kết hợp thuốc trong điều trị bệnh viện**

Ứng dụng được xây dựng trên nền tảng **Java Spring Boot**, hỗ trợ khai phá luật kết hợp từ dữ liệu điều trị đái tháo đường, so sánh thuật toán Apriori và FP-Growth, đồng thời tích hợp kết quả khai phá vào chức năng kê đơn thuốc và gợi ý thuốc kết hợp.

---

## 1. Tài khoản đăng nhập mặc định

Hệ thống tự động khởi tạo dữ liệu tài khoản (seed) khi ứng dụng khởi động lần đầu.

| STT | Username | Password | Role | Quyền hạn chính |
|---|---|---|---|---|
| 1 | `admin` | `admin123` | `ROLE_ADMIN` | Quản trị hệ thống, quản lý dữ liệu, chạy thuật toán khai phá, Benchmark và lựa chọn Active Model |
| 2 | `doctor` | `doctor123` | `ROLE_DOCTOR` | Quản lý khám bệnh, lập đơn thuốc, nhận gợi ý thuốc và tra cứu cảnh báo tương tác thuốc |

### Chi tiết quyền hạn

**Admin – Quản trị viên và Kỹ sư khai phá dữ liệu**

- Toàn quyền quản trị hệ thống.
- Nạp và tiền xử lý dữ liệu CSV (UCI Diabetes).
- Khởi chạy thuật toán Apriori và FP-Growth.
- Thực hiện Benchmark để đo thời gian, bộ nhớ và độ tương đồng Jaccard.
- Chỉ định mô hình khai phá đang hoạt động (Active Model).
- Quản lý người dùng, bệnh nhân và danh mục thuốc.

**Doctor – Bác sĩ điều trị và kê đơn thuốc**

- Quản lý hoạt động khám bệnh và lập đơn thuốc tại `/prescriptions/create`.
- Nhận gợi ý thuốc kết hợp tự động từ Active Model.
- Tra cứu cảnh báo tương tác thuốc (DDI) hai chiều.
- Quyết định thêm hoặc bỏ qua thuốc được hệ thống gợi ý (Add / Ignore).

> **Lưu ý:** Đây là tài khoản mặc định phục vụ chạy thử và demo. Nên thay đổi mật khẩu mặc định trước khi triển khai trong môi trường thực tế.

---

## 2. Yêu cầu môi trường

| Thành phần | Phiên bản / Yêu cầu |
|---|---|
| Java | JDK 17 LTS hoặc Java 21 |
| Maven | 3.8+ |
| Maven Wrapper | Dự án tích hợp sẵn `mvn.cmd` |
| Trình duyệt | Chrome, Edge hoặc Firefox |
| Port mặc định | `8080` |
| Database | H2 In-Memory hoặc MySQL |

**Khuyến nghị:** Trên Windows CMD hoặc PowerShell, chạy lệnh sau trước khi khởi động để hiển thị tiếng Việt đúng chuẩn UTF-8:

```cmd
chcp 65001
```

---

## 3. Hướng dẫn khởi chạy ứng dụng

Hệ thống hỗ trợ hai phương thức khởi chạy.

### Cách 1: Sử dụng H2 In-Memory Database (khuyến nghị khi chấm và demo)

**Ưu điểm:**

- Không cần cài đặt MySQL.
- Không cần cấu hình database thủ công.
- Database được tự động khởi tạo trong RAM.
- Dữ liệu mẫu được khởi tạo khi ứng dụng khởi động.

**Bước 1: Mở terminal tại thư mục gốc của dự án**

```cmd
cd <duong_dan_thu_muc_du_an>
```

**Bước 2: Khởi chạy ứng dụng với profile H2**

```powershell
.\mvn.cmd spring-boot:run "-Dspring-boot.run.profiles=h2"
```

Nếu muốn chạy trên port `8083` thay vì port mặc định `8080`:

```powershell
.\mvn.cmd spring-boot:run "-Dspring-boot.run.profiles=h2" "-Dspring-boot.run.arguments=--server.port=8083"
```

Hoặc chạy trực tiếp từ file JAR đã đóng gói:

```cmd
java -jar target\hospital-drug-association-mining-1.0.0.jar --spring.profiles.active=h2
```

**Bước 3: Truy cập hệ thống**

- Trang chủ: http://localhost:8080
- Trang đăng nhập: http://localhost:8080/login
- H2 Console: http://localhost:8080/h2-console

Thông tin kết nối H2 Console:

| Thuộc tính | Giá trị |
|---|---|
| JDBC URL | `jdbc:h2:mem:hospital_drug_mining` |
| User Name | `sa` |
| Password | Để trống |

### Cách 2: Sử dụng MySQL (XAMPP / MySQL Server)

**Bước 1: Khởi động MySQL**

Đảm bảo MySQL Server hoặc MySQL trong XAMPP đang chạy, mặc định sử dụng port `3306`.

**Bước 2: Khởi tạo cơ sở dữ liệu**

Dự án cung cấp file SQL tổng hợp:

`database/hospital_drug_mining_full.sql`

Có thể nạp toàn bộ cơ sở dữ liệu bằng một lệnh:

```bash
mysql -u root -p < database/hospital_drug_mining_full.sql
```

File SQL tổng hợp được sử dụng để tạo database, 21 bảng và nạp dữ liệu khởi tạo, bao gồm tài khoản, 26 nhóm thuốc, luật kết hợp, Active Model và dữ liệu Benchmark.

**Nếu sử dụng phpMyAdmin hoặc MySQL Workbench:**

1. Mở giao diện quản lý MySQL.
2. Chọn chức năng Import.
3. Chọn file `database/hospital_drug_mining_full.sql`.
4. Nhấn Go / Execute để thực thi.

**Phương án nạp schema và sample data riêng biệt:**

```bash
mysql -u root -p -e "CREATE DATABASE IF NOT EXISTS hospital_drug_mining CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;"
```

```bash
mysql -u root -p hospital_drug_mining < database/schema.sql
```

```bash
mysql -u root -p hospital_drug_mining < database/sample-data.sql
```

**Bước 3: Kiểm tra cấu hình kết nối**

Mở file:

`src/main/resources/application.properties`

Kiểm tra cấu hình kết nối MySQL:

```properties
spring.datasource.url=jdbc:mysql://localhost:3306/hospital_drug_mining?useSSL=false&serverTimezone=UTC&allowPublicKeyRetrieval=true&characterEncoding=UTF-8&createDatabaseIfNotExist=true
spring.datasource.username=root
spring.datasource.password=
```

Điều chỉnh username và password theo cấu hình MySQL trên máy tính.

**Bước 4: Khởi chạy ứng dụng**

```powershell
.\mvn.cmd spring-boot:run
```

Hoặc chạy từ file JAR:

```cmd
java -jar target\hospital-drug-association-mining-1.0.0.jar
```

---

## 4. Các chức năng chính của hệ thống

| STT | Chức năng | Mô tả |
|---|---|---|
| 1 | Dashboard | Hiển thị tổng quan và thống kê hệ thống |
| 2 | Dataset Management | Nạp, quản lý và thống kê dữ liệu điều trị |
| 3 | Apriori Mining | Khai phá luật kết hợp bằng thuật toán Apriori |
| 4 | FP-Growth Mining | Khai phá luật kết hợp bằng thuật toán FP-Growth |
| 5 | Benchmark | So sánh hiệu năng giữa Apriori và FP-Growth |
| 6 | Mining History | Quản lý lịch sử các lần chạy thuật toán |
| 7 | Active Model | Lựa chọn mô hình khai phá đang được sử dụng |
| 8 | Association Rules | Quản lý các luật kết hợp thuốc đã khai phá |
| 9 | Medicine Management | Quản lý 26 nhóm thuốc chuẩn hóa |
| 10 | Patient Management | Quản lý hồ sơ bệnh nhân |
| 11 | Prescription Management | Quản lý đơn thuốc |
| 12 | Drug Recommendation | Gợi ý thuốc kết hợp dựa trên Active Model |
| 13 | DDI Warning | Cảnh báo tương tác thuốc hai chiều |

---

## 5. Danh mục đường dẫn hệ thống (URLs)

Sau khi khởi chạy ứng dụng thành công trên port `8080`, có thể truy cập các phân hệ theo bảng dưới đây.

| Phân hệ | URL | Quyền truy cập |
|---|---|---|
| Trang đăng nhập | http://localhost:8080/login | Public |
| Dashboard | http://localhost:8080/dashboard | Admin, Doctor |
| Kê đơn và gợi ý thuốc | http://localhost:8080/prescriptions/create | Doctor, Admin |
| Danh sách đơn thuốc | http://localhost:8080/prescriptions | Doctor, Admin |
| Quản lý Dataset | http://localhost:8080/mining/dataset | Admin, Doctor |
| Khai phá Apriori | http://localhost:8080/mining/apriori | Admin, Doctor |
| Khai phá FP-Growth | http://localhost:8080/mining/fpgrowth | Admin, Doctor |
| Benchmark | http://localhost:8080/mining/benchmark | Admin, Doctor |
| Lịch sử khai phá và Active Model | http://localhost:8080/mining/history | Admin, Doctor |
| Danh mục luật kết hợp | http://localhost:8080/mining/rules | Admin, Doctor |
| Danh mục thuốc | http://localhost:8080/medicines | Admin, Doctor |
| Quản lý bệnh nhân | http://localhost:8080/patients | Admin, Doctor |

---

## 6. Các lệnh Build và kiểm thử

Dự án tích hợp Maven Wrapper, do đó có thể thực hiện các thao tác build và kiểm thử mà không cần cài Maven riêng.

| Mục đích | Lệnh |
|---|---|
| Chạy toàn bộ 34 bài kiểm thử | `.\mvn.cmd test` |
| Biên dịch và đóng gói JAR | `.\mvn.cmd clean package` |
| Build nhanh, bỏ qua kiểm thử | `.\mvn.cmd clean package -DskipTests` |
| Tải bộ dữ liệu UCI chính thức | `powershell -ExecutionPolicy Bypass -File scripts\download_dataset.ps1` |

### Đóng gói ứng dụng

Sau khi build thành công, file JAR được tạo tại:

```text
target/hospital-drug-association-mining-1.0.0.jar
```

Có thể sử dụng file này để chạy ứng dụng độc lập:

```cmd
java -jar target\hospital-drug-association-mining-1.0.0.jar
```

---

## 7. Cấu trúc thư mục dự án

Một số thư mục và thành phần chính:

```text
Hospital-Drug-Association-Mining/
│
├── database/
│   ├── hospital_drug_mining_full.sql
│   ├── schema.sql
│   └── sample-data.sql
│
├── scripts/
│   └── download_dataset.ps1
│
├── src/
│   ├── main/
│   │   ├── java/
│   │   └── resources/
│   └── test/
│
├── target/
│
├── mvnw
├── mvnw.cmd
├── pom.xml
└── README.md
```

---

## 8. Công nghệ sử dụng

- **Java 17 / Java 21:** Ngôn ngữ lập trình.
- **Spring Boot:** Xây dựng ứng dụng backend.
- **Spring Security:** Xác thực và phân quyền người dùng.
- **Spring Data JPA:** Tương tác với cơ sở dữ liệu.
- **MySQL:** Hệ quản trị cơ sở dữ liệu quan hệ.
- **H2 Database:** Cơ sở dữ liệu chạy trong bộ nhớ phục vụ demo.
- **Apriori:** Thuật toán khai phá luật kết hợp.
- **FP-Growth:** Thuật toán khai phá tập phổ biến.
- **Maven:** Quản lý thư viện, build và kiểm thử dự án.

---

## 9. Lưu ý khi chạy và demo

1. Đảm bảo Java đã được cài đặt và cấu hình biến môi trường `JAVA_HOME`.
2. Kiểm tra port `8080` không bị ứng dụng khác sử dụng.
3. Nếu sử dụng H2, cần khởi chạy với profile `h2`.
4. Nếu sử dụng MySQL, cần khởi động dịch vụ MySQL và kiểm tra cấu hình kết nối.
5. Đăng nhập bằng tài khoản mặc định để kiểm tra quyền Admin và Doctor.
6. Chỉ định Active Model trước khi kiểm tra chức năng gợi ý thuốc nếu hệ thống chưa có mô hình đang hoạt động.
7. Sử dụng tài khoản demo và dữ liệu mẫu cho mục đích kiểm thử, trình diễn.

---

**Project:** Hospital Drug Association Mining System  
**Platform:** Java Spring Boot  
**Database:** H2 / MySQL  
**Algorithms:** Apriori / FP-Growth  
**Default Port:** 8080
