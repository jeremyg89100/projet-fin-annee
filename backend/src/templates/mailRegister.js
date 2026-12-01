const email = ''; //mail de l'envoyeur (celui du site)
const name = userName;
const verificationLink = ''; //ajouter le lien de site avec token pour accéder

const mailOptions = {
   from: '',
   to: emailUser,
   subject: 'Verification email',
   html: `
   <div style="font-family: Arial, sans-serif; background-color: #f4f4f4; padding: 30px;">
     <table align="center" width="100%" style="max-width: 500px; background-color: #ffffff; border-radius: 8px; padding: 30px;">
       <tr>
         <td style="text-align: center;">
           <h1 style="color: #333333; margin-bottom: 10px;">Hello, ${name}</h1>
           <p style="color: #666666; font-size: 16px; margin-bottom: 30px;">
             To access the website, please click on the button below.
           </p>

           <a href="${verificationLink}"
              style="background-color: #4f46e5; color: #ffffff; padding: 14px 28px;
                     text-decoration: none; border-radius: 6px; font-size: 16px;
                     font-weight: bold; display: inline-block;">
             Verify my email
           </a>

           <p style="color: #999999; font-size: 12px; margin-top: 30px;">
             If the button doesn't work, copy and paste this link into your browser:<br>
             <a href="${verificationLink}" style="color: #4f46e5;">${verificationLink}</a>
           </p>
         </td>
       </tr>
     </table>
   </div>
   `.replace('{{name}}', userName)
};

transporter.sendMail(mailOptions, (error, info) => {
   if (error) {
       return console.error('Error:', error);
   }
   console.log('Email sent:', info.response);
});