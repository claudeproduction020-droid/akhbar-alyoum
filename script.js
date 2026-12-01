const now = new Date();
document.getElementById('today').textContent = now.toLocaleDateString('ar-DZ',{weekday:'long',year:'numeric',month:'long',day:'numeric'});
document.getElementById('year').textContent = now.getFullYear();
