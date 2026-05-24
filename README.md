1) Define the Application Architecture First

Before writing more code, decide where encryption happens.

For a password manager the correct architecture is:

React Native App
      ↓
Local Encryption Layer
      ↓
Encrypted Vault
      ↓
Backend API
      ↓
Database (Encrypted Data Only)

Important rule:

❌ Backend should never see raw passwords
✅ Backend should store only encrypted data

This is called Zero-Knowledge Architecture.


Categories : 
1) Login Credentials 
2) Bank Details 
3) Notes
4) Account Details 
5) Photo and Videos Maybe



Register -> User Create Vault enter credentials with no specific fields put credentials in textbox -> Secure Vault stored on the Device