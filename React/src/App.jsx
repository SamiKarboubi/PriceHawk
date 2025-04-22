import { useState ,useEffect} from 'react'
import reactLogo from './assets/react.svg'
import viteLogo from '/vite.svg'
import axios from 'axios';
import {Routes,Route} from 'react-router-dom';
import Home from './pages/Home';
import Recherche from './pages/Recherche';
import Login from './pages/Login';
import Register from './pages/Register';
import Favoris from './pages/Favoris';
import RequireAuth from './components/Functions';


function App() {
  return (
    <main>
      <Routes>
        <Route path="/" element={<Home />}/>
        <Route path="/recherche" element={<Recherche />}/>
        <Route path="/login" element={<Login />}/>
        <Route path="/register" element={<Register />}/>
        <Route path="/favoris" element={<RequireAuth>
                                          <Favoris />
                                        </RequireAuth>}/>
      </Routes>
    </main>
  )
}
  

export default App
