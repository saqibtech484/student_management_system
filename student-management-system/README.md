# Student Management System (MERN) v2

## Portals

| Role | Kaun banata hai | Kya kar sakta hai |
|---|---|---|
| Admin (main, aik) | Pehli dafa website par (ya `npm run admin`) | Sab kuch, co-admin banana, activity log |
| Co-admin | Sirf admin | Teacher, staff, student accounts aur tamam records |
| Teacher | Admin / co-admin | Apni assigned classes: students list, attendance, results (add / edit) |
| Staff | Admin / co-admin | Students list, fee record add, payment lena, receipt |
| Student | Admin / co-admin | Sirf apna record: attendance, results, fees |

**Login sab ka email + password se hota hai.** Har account ki email alag honi chahiye. Har user **My account** page par apni email verify karta hai, us ke baad password change kar sakta hai.

## Chalane ka tareeqa

Zaroorat: **Node.js 20 ya naya**, aur MongoDB (local ya Atlas).

```bash
npm install
npm run dev
```

Website: http://localhost:5173 (API: http://localhost:5000)

`.env` file na ho to `.env.example` ko copy karke `.env` banayein aur `MONGO_URI`, `JWT_SECRET` set karein.

### Pehli dafa login

- **Naya database hai:** website kholein, **Create admin account** form dikhega (naam, email, password). Admin ban jane ke baad yeh form dobara nahi aata.
- **Purana database hai:** purani email aur purana password se sign in karein. Sab se purana admin main admin ban jata hai, baqi co-admin. Students, attendance, results aur fees waise hi rehte hain.
- **Pichla version (username login) istemal kiya tha:** purane accounts mein email na ho to admin **Accounts** page par Edit se email daale. Agar main admin ki email hi set nahi to `npm run admin` chalayein.

Upgrade se pehle database ka backup le lein.

### Accounts banana

1. Students page par students add karein, **email ke saath** (email ke baghair student ka login nahi banta).
2. **Accounts** page par teacher banayein aur classes assign karein, staff aur co-admin banayein.
3. Students ke login: aik aik (Students page par chabi wala button) ya **Sab students ke login banayein** (CSV download hoti hai).

Password sirf banate waqt dikhta hai. Kho jaye to **Reset password** karein.

## Email setup (verification aur password reset code)

`.env` mein `SMTP_*` khali hon to code **server ke terminal** mein print hota hai (sirf testing ke liye).

Gmail ke liye:

1. Google Account mein 2-Step Verification on karein.
2. "App Password" banayein.
3. `.env` mein:

```
SMTP_HOST=smtp.gmail.com
SMTP_PORT=465
SMTP_USER=aap@gmail.com
SMTP_PASS=app_password_yahan
SMTP_FROM=aap@gmail.com
```

4. Server restart karein.

## Admin password bhool gaye?

- Email verify hai to login page par **Password bhool gaye?** (apni email likhein)
- Warna server wale computer par `npm run admin`.

Phone (SMS) se reset shamil nahi, kyun ke SMS service paid hoti hai.

## Self-registration chalu karna (abhi band hai)

In 5 files mein `SELF-REGISTRATION` likha hua block dhoondein:

| File | Kya karna hai |
|---|---|
| `controllers/authController.js` | `>>>` aur `<<<` ke beech lines ka comment hatayein |
| `routes/authRoutes.js` | same |
| `src/pages/Register.jsx` | same |
| `src/App.jsx` (import) | same |
| `src/App.jsx` (route) aur `src/pages/Auth.jsx` | Sirf dono marker lines (`{/* >>>` aur `<<< ... */}`) delete karein |

VS Code mein lines select karke `Ctrl + /` se comment hat jata hai. Khud banaya hua account **disabled** hota hai; admin Accounts page se chalu karega.

## Security

- Passwords bcrypt se hash hote hain
- Har API par server side role check
- 5 ghalat passwords par 15 minute lock, aur rate limit
- Email code 10 minute valid, 5 koshishein
- Password change / reset / account band hone par purane logins khatam
- Activity log (admin)

## Online lagane se pehle

- HTTPS istemal karein
- Pehla admin online banana ho to `.env` mein `SETUP_KEY` (lamba random text) set karein; form yeh code maangega
- `.env` mein `NODE_ENV=production`, `CLIENT_ORIGIN=https://aap-ka-domain`
- Frontend build: `VITE_API_URL=https://aap-ka-api/api npm run build`
- SMTP set karein (production mein code terminal par print nahi hota)
- Database ka regular backup

`.env` kisi ko na bhejein aur GitHub par upload na karein.
