import {
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  sendPasswordResetEmail,
  signOut,
} from "https://www.gstatic.com/firebasejs/10.7.0/firebase-auth.js";

import {
  collection,
  addDoc,
  getDocs,
  query,
  where,
  deleteDoc,
  doc,
  getDoc,
} from "https://www.gstatic.com/firebasejs/10.7.0/firebase-firestore.js";

import {
  ref,
  uploadBytesResumable,
  getDownloadURL,
  deleteObject,
} from "https://www.gstatic.com/firebasejs/10.7.0/firebase-storage.js";

class SafeLockerApp {
  constructor() {
    this.currentUser = null;
    this.currentFile = null;
    this.init();
  }

  init() {
    this.checkAuth();
    this.setupEventListeners();
    if (
      window.location.pathname.includes("index.html") ||
      window.location.pathname === "/"
    ) {
      this.loadUserFiles();
    }
  }

  checkAuth() {
    const user = localStorage.getItem("safeLockerUser");
    if (user) {
      this.currentUser = JSON.parse(user);
      this.updateUI();

      if (
        window.location.pathname.includes("login.html") ||
        window.location.pathname.includes("signup.html") ||
        window.location.pathname.includes("forgot-password.html")
      ) {
        window.location.href = "index.html";
      }
    } else {
      if (
        window.location.pathname.includes("index.html") ||
        window.location.pathname === "/"
      ) {
        window.location.href = "login.html";
      }
    }
  }

  setupEventListeners() {
    const loginForm = document.getElementById("loginForm");
    if (loginForm) {
      loginForm.addEventListener("submit", (e) => this.handleLogin(e));
    }

    const signupForm = document.getElementById("signupForm");
    if (signupForm) {
      signupForm.addEventListener("submit", (e) => this.handleSignup(e));

      const passwordInput = document.getElementById("password");
      const confirmInput = document.getElementById("confirmPassword");

      if (passwordInput) {
        passwordInput.addEventListener("input", () =>
          this.checkPasswordStrength()
        );
      }
      if (confirmInput) {
        confirmInput.addEventListener("input", () => this.checkPasswordMatch());
      }
    }

    const forgotForm = document.getElementById("forgotForm");
    if (forgotForm) {
      forgotForm.addEventListener("submit", (e) =>
        this.handleForgotPassword(e)
      );
    }

    const uploadArea = document.getElementById("uploadArea");
    if (uploadArea) {
      uploadArea.addEventListener("dragover", (e) => this.handleDragOver(e));
      uploadArea.addEventListener("dragleave", (e) => this.handleDragLeave(e));
      uploadArea.addEventListener("drop", (e) => this.handleDrop(e));
    }

    const fileInput = document.getElementById("fileInput");
    if (fileInput) {
      fileInput.addEventListener("change", (e) =>
        this.handleFileSelect(e.target.files)
      );
    }
  }

  updateUI() {
    const userEmail = document.getElementById("userEmail");
    if (userEmail && this.currentUser) {
      userEmail.textContent = this.currentUser.email;
    }
  }

  async handleLogin(e) {
    e.preventDefault();
    const email = document.getElementById("email").value;
    const password = document.getElementById("password").value;

    this.showLoading(true);

    try {
      const userCredential = await signInWithEmailAndPassword(
        window.firebaseAuth,
        email,
        password
      );
      const user = userCredential.user;

      localStorage.setItem(
        "safeLockerUser",
        JSON.stringify({
          id: user.uid,
          email: user.email,
        })
      );

      this.showMessage("Login successful!", "success");

      setTimeout(() => {
        window.location.href = "index.html";
      }, 1000);
    } catch (error) {
      this.showMessage("Login failed: " + error.message, "error");
    } finally {
      this.showLoading(false);
    }
  }

  async handleSignup(e) {
    e.preventDefault();
    const email = document.getElementById("email").value;
    const password = document.getElementById("password").value;
    const username = document.getElementById("username").value;
    const confirmPassword = document.getElementById("confirmPassword").value;

    if (password !== confirmPassword) {
      this.showMessage("Passwords do not match.", "error");
      return;
    }

    if (password.length < 6) {
      this.showMessage("Password must be at least 6 characters.", "error");
      return;
    }

    this.showLoading(true);

    try {
      const userCredential = await createUserWithEmailAndPassword(
        window.firebaseAuth,
        email,
        password
      );
      const user = userCredential.user;

      await addDoc(collection(window.firebaseDb, "users"), {
        userId: user.uid,
        email: email,
        username: username,
        createdAt: new Date(),
      });

      this.showMessage(
        "Account created successfully! Redirecting to login...",
        "success"
      );

      setTimeout(() => {
        window.location.href = "login.html";
      }, 2000);
    } catch (error) {
      this.showMessage("Registration failed: " + error.message, "error");
    } finally {
      this.showLoading(false);
    }
  }

  async handleForgotPassword(e) {
    e.preventDefault();
    const email = document.getElementById("email").value;

    this.showLoading(true);

    try {
      await sendPasswordResetEmail(window.firebaseAuth, email);
      this.showMessage(
        "Password reset email sent! Check your inbox.",
        "success"
      );
    } catch (error) {
      this.showMessage("Failed to send reset email: " + error.message, "error");
    } finally {
      this.showLoading(false);
    }
  }

  checkPasswordStrength() {
    const password = document.getElementById("password").value;
    const strengthDiv = document.getElementById("passwordStrength");

    if (!strengthDiv) return;

    if (password.length === 0) {
      strengthDiv.textContent = "";
      return;
    }

    let strength = "weak";
    let color = "weak";

    if (password.length >= 8) {
      strength = "medium";
      color = "medium";
    }
    if (
      password.length >= 8 &&
      /[A-Z]/.test(password) &&
      /[0-9]/.test(password)
    ) {
      strength = "strong";
      color = "strong";
    }

    strengthDiv.textContent = `Password strength: ${strength}`;
    strengthDiv.className = color;
  }

  checkPasswordMatch() {
    const password = document.getElementById("password").value;
    const confirmPassword = document.getElementById("confirmPassword").value;
    const matchDiv = document.getElementById("passwordMatch");

    if (!matchDiv) return;

    if (confirmPassword.length === 0) {
      matchDiv.textContent = "";
      return;
    }

    if (password === confirmPassword) {
      matchDiv.textContent = "Passwords match";
      matchDiv.className = "strong";
    } else {
      matchDiv.textContent = "Passwords do not match";
      matchDiv.className = "weak";
    }
  }

  handleDragOver(e) {
    e.preventDefault();
    const uploadArea = document.getElementById("uploadArea");
    if (uploadArea) {
      uploadArea.classList.add("drag-over");
    }
  }

  handleDragLeave(e) {
    e.preventDefault();
    const uploadArea = document.getElementById("uploadArea");
    if (uploadArea) {
      uploadArea.classList.remove("drag-over");
    }
  }

  handleDrop(e) {
    e.preventDefault();
    const uploadArea = document.getElementById("uploadArea");
    if (uploadArea) {
      uploadArea.classList.remove("drag-over");
    }

    const files = e.dataTransfer.files;
    this.handleFileSelect(files);
  }

  getFileCategory(file) {
    const type = file.type;
    if (type.startsWith("image/")) return "photos";
    if (type.startsWith("video/")) return "videos";
    if (
      type.includes("pdf") ||
      type.includes("document") ||
      type.includes("text")
    )
      return "documents";
    if (type.startsWith("audio/")) return "songs";
    return "other";
  }

  async handleFileSelect(files) {
    if (!files || files.length === 0) return;

    const file = files[0];

    if (file.size > 500 * 1024 * 1024) {
      this.showMessage("File size exceeds 500MB limit", "error");
      return;
    }

    this.showUploadProgress(true);

    try {
      const user = JSON.parse(localStorage.getItem("safeLockerUser"));
      const category = this.getFileCategory(file);

      const storagePath = `users/${user.id}/${category}/${file.name}`;
      const storageRef = ref(window.firebaseStorage, storagePath);
      const uploadTask = uploadBytesResumable(storageRef, file);

      uploadTask.on(
        "state_changed",
        (snapshot) => {
          const progress =
            (snapshot.bytesTransferred / snapshot.totalBytes) * 100;
          this.updateUploadProgress(progress);
        },
        (error) => {
          this.showMessage("Upload failed: " + error.message, "error");
          this.showUploadProgress(false);
        },
        async () => {
          const downloadURL = await getDownloadURL(uploadTask.snapshot.ref);

          await addDoc(collection(window.firebaseDb, "files"), {
            userId: user.id,
            name: file.name,
            type: file.type,
            size: file.size,
            category: category,
            storagePath: storagePath,
            downloadURL: downloadURL,
            uploadedAt: new Date(),
          });

          this.showMessage("File uploaded successfully!", "success");
          this.loadUserFiles();
          this.showUploadProgress(false);
        }
      );
    } catch (error) {
      this.showMessage("Upload failed: " + error.message, "error");
      this.showUploadProgress(false);
    }
  }

  async loadUserFiles() {
    try {
      const user = JSON.parse(localStorage.getItem("safeLockerUser"));
      const q = query(
        collection(window.firebaseDb, "files"),
        where("userId", "==", user.id)
      );
      const querySnapshot = await getDocs(q);

      const files = [];
      querySnapshot.forEach((doc) => {
        const fileData = doc.data();
        files.push({
          id: doc.id,
          ...fileData,
          uploadedAt: fileData.uploadedAt?.toDate() || new Date(),
        });
      });

      this.displayFiles(files);
    } catch (error) {
      console.error("Error loading files:", error);
    }
  }

  displayFiles(files) {
    const filesGrid = document.getElementById("filesGrid");
    if (!filesGrid) return;

    if (files.length === 0) {
      filesGrid.innerHTML =
        '<div class="empty-state">No files uploaded yet</div>';
      return;
    }

    filesGrid.innerHTML = files
      .map(
        (file) => `
            <div class="file-card" onclick="app.selectFile('${file.id}')">
                <div class="file-icon">${this.getFileIcon(file.type)}</div>
                <div class="file-name">${file.name}</div>
                <div class="file-size">${this.formatFileSize(file.size)}</div>
                <div class="file-date">${this.formatDate(file.uploadedAt)}</div>
            </div>
        `
      )
      .join("");
  }

  getFileIcon(fileType) {
    const icons = {
      pdf: "📄",
      jpg: "🖼️",
      jpeg: "🖼️",
      png: "🖼️",
      gif: "🖼️",
      mp4: "🎬",
      mov: "🎬",
      avi: "🎬",
      mp3: "🎵",
      wav: "🎵",
      doc: "📝",
      docx: "📝",
      txt: "📝",
    };

    if (fileType.startsWith("image/")) return "🖼️";
    if (fileType.startsWith("video/")) return "🎬";
    if (fileType.startsWith("audio/")) return "🎵";

    const extension = fileType.split("/").pop();
    return icons[extension] || "📁";
  }

  formatFileSize(bytes) {
    if (bytes === 0) return "0 Bytes";
    const k = 1024;
    const sizes = ["Bytes", "KB", "MB", "GB"];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + " " + sizes[i];
  }

  formatDate(date) {
    return (
      new Date(date).toLocaleDateString() +
      " " +
      new Date(date).toLocaleTimeString()
    );
  }

  selectFile(fileId) {
    this.currentFile = fileId;
    this.showFileModal();
  }

  showFileModal() {
    const modal = document.getElementById("fileModal");
    if (modal) {
      modal.style.display = "flex";
    }
  }

  closeFileModal() {
    const modal = document.getElementById("fileModal");
    if (modal) {
      modal.style.display = "none";
    }
  }

  async downloadSelectedFile() {
    if (!this.currentFile) return;

    try {
      const fileDoc = await getDoc(
        doc(window.firebaseDb, "files", this.currentFile)
      );
      const fileData = fileDoc.data();

      const link = document.createElement("a");
      link.href = fileData.downloadURL;
      link.download = fileData.name;
      link.click();

      this.showMessage("Download started!", "success");
      this.closeFileModal();
    } catch (error) {
      this.showMessage("Download failed: " + error.message, "error");
    }
  }

  async deleteSelectedFile() {
    if (!this.currentFile) return;

    if (confirm("Are you sure you want to delete this file?")) {
      try {
        const fileDoc = doc(window.firebaseDb, "files", this.currentFile);
        const fileSnapshot = await getDoc(fileDoc);
        const fileData = fileSnapshot.data();

        const fileRef = ref(window.firebaseStorage, fileData.storagePath);
        await deleteObject(fileRef);

        await deleteDoc(fileDoc);

        this.showMessage("File deleted successfully!", "success");
        this.closeFileModal();
        this.loadUserFiles();
      } catch (error) {
        this.showMessage("Delete failed: " + error.message, "error");
      }
    }
  }

  showUploadProgress(show) {
    const progressBar = document.getElementById("progressBar");
    const progress = document.getElementById("progress");

    if (progressBar) {
      progressBar.style.display = show ? "block" : "none";
    }
    if (progress && !show) {
      progress.style.width = "0%";
    }
  }

  updateUploadProgress(percent) {
    const progress = document.getElementById("progress");
    if (progress) {
      progress.style.width = percent + "%";
    }
  }

  showLoading(show) {
    const buttons = document.querySelectorAll(".auth-button");
    buttons.forEach((button) => {
      const buttonText = button.querySelector(".button-text");
      if (buttonText) buttonText.style.display = show ? "none" : "block";
    });
  }

  showMessage(message, type) {
    const errorDiv = document.getElementById("errorMessage");
    const successDiv = document.getElementById("successMessage");

    if (type === "error" && errorDiv) {
      errorDiv.textContent = message;
      errorDiv.style.display = "block";
      if (successDiv) successDiv.style.display = "none";
    } else if (type === "success" && successDiv) {
      successDiv.textContent = message;
      successDiv.style.display = "block";
      if (errorDiv) errorDiv.style.display = "none";
    }

    setTimeout(() => {
      if (errorDiv) errorDiv.style.display = "none";
      if (successDiv) successDiv.style.display = "none";
    }, 5000);
  }

  logout() {
    signOut(window.firebaseAuth).then(() => {
      localStorage.removeItem("safeLockerUser");
      window.location.href = "login.html";
    });
  }
}

function logout() {
  app.logout();
}
function filterFiles(category) {
  document
    .querySelectorAll(".tab")
    .forEach((tab) => tab.classList.remove("active"));
  event.target.classList.add("active");
  app.loadUserFiles();
}
function closeModal() {
  app.closeFileModal();
}
function downloadSelectedFile() {
  app.downloadSelectedFile();
}
function deleteSelectedFile() {
  app.deleteSelectedFile();
}

let app;
document.addEventListener("DOMContentLoaded", () => {
  app = new SafeLockerApp();
});
