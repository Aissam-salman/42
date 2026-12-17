# WebServe
*This project has been created as part of the 42 curriculum by tgomez-f, alamjada, tibras.*

# Description:

The goal of this project is to recreate a server web. Because there is a lot of way to do so, we were invited to do it on the base of NGINX, and using the HTTP / TCP protocols, with the rules given in the RFC (Request For Comments)

The technical parts of this project were :

	Create the server based on a .conf file. It can initialize multiple servers at the same time. 

	Having all the treatment of I/O operations in one poll loop, it must therefore monitor read and write at the same time and be non-blocking (not stay on a client action for too long and leave the others while waiting for the slow client)

	Implementation of Common Gateway Interfaces to manipulate files through different scripts.

# Instructions: 

Run the server using this : make && ./WebServ path_to_file.conf

You can use it and create request corresponding to your desire by following some standards we created based on nginx.

Tests : 
	- Via curl : curl -X GET http://localhost:8090 : Sending a request method GET to the URL http://localhost:8090

	- Via browser

	- Load tests : siege / ab
		Ex : siege -b -c 25 -t 10s http://127.0.0.1:8090/files -> Benchmark mode, 25 users, runnning for 10seconds to the URL given

# Resources : 

	Nginx documentation : https://nginx.org/en/docs/
	Nginx in 100s : https://youtu.be/JKxlsvZXG7c?si=Bos634nvvMeMpD9B
	NGINX Tutorial for Beginners : https://youtu.be/9t9Mp0BGnyI?si=F_5jDhOwwGsgyVAb
	HTTP : comprendre l'essentiel en 4 minutes : https://www.youtube.com/watch?v=WGdOWtKL5nA&t
	ECE 252 Lecture 26: Asynchronous I/O with select, poll : https://www.youtube.com/watch?v=tAGF0T2cXRA&t=2935s
	How to build a web client ? (sockets) : https://www.youtube.com/watch?v=bdIiTxtMaKA
	Program your own web server in C. (sockets) : https://www.youtube.com/watch?v=esXw4bdaZkc&t=6s 
