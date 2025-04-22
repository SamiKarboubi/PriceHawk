import { Navigate } from "react-router-dom";
import { jwtDecode  } from "jwt-decode";
import axiosInstance from "./axiosInstance";

export const isTokenValid = () => {
    const token = localStorage.getItem("access_token");
    if (!token) return false;
  
    try {
      const decoded = jwtDecode(token);
      const now = Date.now() / 1000;
      return decoded.exp > now;
    } catch (e) {
      return false;
    }
  };


const RequireAuth = ({ children }) => {
    const token = localStorage.getItem('access_token');

    if (!token || !isTokenValid()) {
        return <Navigate to="/login" replace />;
    }
    return children;
};

export const getFavoris = async (setFavoris) => {
  const token = localStorage.getItem('access_token');
  if (!token) return;
  try {
      const res = await axiosInstance.get('http://127.0.0.1:8000/api/favoris/');
  
      const favs = res.data.favoris.map(f => f.product);
      setFavoris(favs);
  } catch (err) {
      console.error(err);
  }
}

export const handlesuppfavori = async (id,setFavoris,favoris) => {
  try {
    const token = localStorage.getItem('access_token');
    const res = await axiosInstance.post(
      "http://127.0.0.1:8000/api/supp_favori/",
      { "produit_id": id });
     
    const updatedFavoris = favoris.filter(favori => favori !== id);
    setFavoris(updatedFavoris);
  }catch(err){
    console.error(err);
  }
};

export const handleaddfavori = async (id,setFavoris) => {
  try {
    const token = localStorage.getItem('access_token');
    const res = await axiosInstance.post(
      "http://127.0.0.1:8000/add_favori/",
      { "produit_id": id }
    );
    setFavoris(prevFavoris => [...prevFavoris,id]);
    console.log(res.data);
  } catch (err) {
    alert('Une erreur est survenue: ' + err.message);
    console.error(err);
  }
};

export default RequireAuth;


