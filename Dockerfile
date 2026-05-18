# Usa una imagen ultra-ligera de nginx
FROM nginx:alpine

# Copia los archivos del proyecto a la carpeta de nginx
COPY . /usr/share/nginx/html

# Expone el puerto 80 del contenedor
EXPOSE 80
